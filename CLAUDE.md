# Duende Quest — mapa técnico para Claude (Fase 0, auditoría del 17-nov-2026)

> Documento interno. `*.md` está en `.assetsignore`, así que **no se publica**.
> Reglas del dueño (siguen vigentes, no se negocian):
> - No tocar el token $DUENDE, el staking, las donaciones, la verificación de pagos SOL/$DUENDE/Stars ni los precios.
> - Los pagos son manuales: el dueño entrega con `/entregar` o con el Modo Dios.
> - El bot de Telegram no se toca: queda estable.
> - Probar con el sonido apagado: `localStorage dq_mmo_sonido='0'`.
> - Cada `git push` despliega a producción.
> - Para publicar: `node tools/version.mjs N`, luego `node tools/verificar.mjs`, commit y push, después `node tools/humo_produccion.mjs`, y una fila nueva en `HISTORIAL-DUENDE.md`.
> - Contexto largo: `HISTORIAL-DUENDE.md` y `SIGUIENTE.md` (búscalo con grep, es enorme).

---

## 1. Piezas y despliegue

| Pieza | Archivo | Qué hace |
|---|---|---|
| Worker de entrada | `worker.js` | Enruta `/api/*`, `/mmo/ws`, `/mmo/ev`, `/mmo/cw` y `/api/mantenimiento`. Todo lo demás son estáticos. |
| Configuración | `wrangler.toml` | `[assets] directory="."`: **la raíz entera es pública salvo lo que liste `.assetsignore`** (es una lista negra). `run_worker_first` solo para rutas dinámicas. Un único DO `MMO` → clase `MmoWorld` (SQLite, plan gratuito). |
| Servidor del MMO | `functions/mmo/world.js` (4149 líneas) + ~30 módulos mezclados con `Object.assign` sobre el prototipo (`combate.js`, `mazmorras.js`, `mundo3d.js`, `dios.js`, `social.js`...) | Un solo Durable Object, `idFromName('mundo-1')` (`worker.js:83`), lleva el 2D (CLASSIC), el 3D (ORIGINS) y el HTTP de Chicha Wars. |
| Cliente 2D (CLASSIC) | `mmo/index.html` + `mmo/js/client.js` (6492 líneas) | Se apoya en `data.js` (compartido con el servidor), `fondo2d.js` y `marioneta.js`. |
| Cliente 3D (ORIGINS) | `mundo/index.html` + `mundo/js/mundo.js` (10 721 líneas) | El mismo WebSocket `/mmo/ws`, con `hola { modo: '3d' }` (`functions/mmo/mundo3d.js:11`). |
| Datos compartidos | `mmo/js/data.js` | Mapas, monstruos, ítems, `FIS`, `TICK_MS=100`, `SUELO=400` y `VERSION` (hoy 393). Los importan el cliente y el servidor: **cambiar un número aquí cambia las reglas en los dos lados**. |
| Arcade / Mini App antigua | `game.html`, `js/*.js` | Va aparte del MMO. Este sí habla con Supabase directamente desde el navegador. |
| Pruebas locales | `tools/mmo_local.mjs` | Ejecuta el `world.js` real en Node con almacenamiento en memoria, porque `wrangler dev` no corre DOs en esta máquina. Lo usan `tools/arnes_mmo.mjs`, `tools/verificar.mjs`, `qa_*.mjs`, `sim_*.mjs` y `soak_mmo.mjs`. Con el host `localhost`, el cliente expone `window.__dq` (`client.js:6492`). |
| Cache de JS | `?v=N` en los `import` de `client.js` (`data.js?v=393`) y en el HTML | Si cambias un JS sin subir el `?v=`, el jugador sigue con la versión vieja. Para subirlo: `tools/version.mjs`. |

---

## 2. Motor y renderizado 2D (`mmo/js/client.js`)

- **Canvas 2D** sin motor externo: `cv.getContext('2d', { alpha: false })` (`client.js:200`) con `imageSmoothingEnabled=false` (pixel art).
  - Resolución lógica `VW` de 800 (horizontal) o 400 (vertical) (`client.js:196-226`).
  - La cámara sigue al jugador con suavizado `camX += (obj-camX)*.15` (`client.js:5098`).
- **Game loop:** `requestAnimationFrame(bucle)` (`client.js:6458-6489`).
  - **Timestep fijo de 60 Hz:** `PASO = 1000/60` con un acumulador topado en 200 ms (`client.js:6439-6464`).
  - `fisica()` corre N veces por cuadro y `dibujar()` una sola vez, solo si hubo al menos un paso.
  - El jugador propio se dibuja **interpolado** entre `P.px` y `P.x` según `acum/PASO` (`client.js:6468-6473`).
- **Física local:** `fisica()` (`client.js:1290`). Gravedad, dash, coyote time y buffer de salto, `sueloEn(...)` para las plataformas y muros de mazmorra.
- **Otros jugadores y monstruos:** buffer de posiciones con **interpolación** 110 ms en el pasado para los monstruos y 230 ms para los jugadores (`interpolar()`, `client.js:1213`).
- **Culling:**
  - Los monstruos fuera de `[-150, VW+150]` no se dibujan (`client.js:4661`).
  - No se dibujan los jugadores que no llegan en la foto desde hace más de 1,5 s (`fueraDeFoto`, `client.js:1166`).
  - El minimapa se pinta cada 3 cuadros.
  - **Modo ligero:** si la media es inferior a ~36 FPS en dos tandas de 5 s, salen menos partículas y sin mezcla aditiva (`client.js:6445-6456`).
- **Juice existente:**
  - hit-stop: `pausaGolpe` de 50 ms (`client.js:774`);
  - temblor de pantalla: `sacudir` (`client.js:775, 815`);
  - retroceso visual del monstruo: `o.empuje` (`client.js:4659`);
  - partículas, números de daño por color (`COLOR_GOLPE`) y fundido al cruzar portales.
- **Audio:** ya usa **Web Audio** (`client.js:372-436`).
  - SFX en mp3 decodificados una sola vez en `AudioBuffer`. Cada golpe es un `BufferSource` con un anti-spam de 45 ms.
  - Tonos sintetizados con osciladores (`TONOS`).
  - La música es un `<audio>` aparte.
  - Silencio: `dq_mmo_sonido='0'`.
- **UI:** es DOM y no canvas: modales, inventario y equipo (`RANURAS`, `inv-lista`, `client.js:3490`), y la barra de habilidades.
  - Para el texto usa `esc()` (`client.js:5771`). Los nombres que vienen del servidor se escapan antes de llegar a `innerHTML`.

## 3. Flujo de red real

**No hay Supabase Realtime.** El multijugador es **un WebSocket JSON contra un Durable Object**.

1. `new WebSocket(wss://host/mmo/ws)` (`client.js:612`). Pasa por `worker.js:81-89` y llega a `MmoWorld.fetch` (`world.js:305`).
   - Allí se aplican los topes: 300 jugadores, 24 sockets por IP (o por /64 en IPv6), 60 por /48 y 40 sockets sin identificar (`world.js:322-347`).
   - El socket se acepta con `servidor.accept()` (`world.js:353`). **No usa la Hibernation API**, así que el DO se queda en memoria mientras haya alguien conectado.
2. Al abrir, el cliente manda `hola` con un único tipo de autenticación (`world.js:584`):
   - `tg`: `initData` de Telegram verificado con HMAC y validez de 24 h (`world.js:618`, `functions/api/lib.js:208`). El uid queda como `tg:<id>`.
   - `web`: JWT de Supabase Auth verificado contra `/auth/v1/user` (`lib.js:191`). El uid queda como `web:<uuid>`.
   - `inv`: token de invitado de 32 caracteres hex, guardado en el `localStorage` del navegador, más una prueba de trabajo `pow` (`world.js:115-122`). El uid queda como `inv:` + sha256 truncado.
   - Si a los 8 s no llegó el `hola`, el servidor corta la conexión.
3. **El cliente manda intenciones.** El tope es de 60 mensajes por segundo y se expulsa al pasar de 200. Cada mensaje se limita a 4 kB, salvo la copia de seguridad del dueño (`world.js:474-485`). Mensajes:
   - `mv {x,y,f,a}`: se manda solo cuando hay cambios. Al girar o saltar sale enseguida (50 ms); al avanzar, cada 200 ms (100 ms en el aire) (`client.js:1328-1346`).
   - `atk`, `hab`, `pw`, `comprar`, `equipar`, `portal`, `chat`, etc.: el despacho está en `world.js:490-580`.
4. **El servidor simula a 10 Hz** (`TICK_MS=100`, en `tick()`, `world.js:3699`).
   - Agrupa a los jugadores por `s.k`, la clave de su mapa o instancia.
   - Por cada clave, `simularMapa()` (`world.js:3756`) se encarga de:
     - la reaparición de monstruos;
     - la IA (`pensar`);
     - los proyectiles;
     - la regeneración.
   - Después emite **una foto `s` por mapa**: `p` (jugadores), `m` (monstruos), `b` (balas) y `z` (zonas).
   - **Filtrado por zona:**
     - un jugador solo recibe la foto de su mapa (`aClave`);
     - con más de 12 jugadores, a cada uno le llegan solo los que están a menos de `VISTA_2D=1100` px, con un tope de 40, y los lejanos (más de 450 px) en una foto sí y otra no (`world.js:3862-3888`);
     - **monstruos (desde la Fase 1):** cada jugador recibe solo los que tiene a menos de `VISTA_MON=1000` px, y no los suelta hasta pasar los 1250 px (`MARGEN_MON`). Siempre van los jefes, los especiales (`o.ex`) y el más cercano del tipo de su misión (`monstruosDe`). Los que el cliente aún no conoce llegan completos en `mn`; el cliente borra los que dejan de llegar. `s.mv` guarda lo que conoce cada cliente y se reinicia al entrar a un mapa.
   - **Reconciliación (desde la Fase 1):** cada corrección de posición (`corregir()`, mensaje `snap`) lleva un número `n`. El cliente lo devuelve en cada `mv` como `sq`, y hasta entonces `mover()` ignora en silencio las posiciones que ya venían de camino (antes provocaban tirones en cadena). Tiene un tope de 2 s; un cliente viejo sin `sq` sigue con la ventana `snapHasta`.
   - Los eventos sueltos (`at` golpe, `md` monstruo muerto, `pl` jugador que sale, `toast`...) van por `aClave`.
5. **Persistencia:**
   - Cada personaje es un objeto `c` en el **almacenamiento del DO** con la clave `'c:' + uid` (`world.js:709, 3683`). **No está en Supabase.**
   - Se guarda cada 60 s si hubo cambios, la posición cada 5 min y siempre al cerrar (`world.js:154-160, 3652`).
   - El estado global también vive en el DO: `ranking`, `pedidos`, `retiros`, `fondo`, `firma:*`, `ref:*`, etc.
6. **HTTP auxiliar al mismo DO:**
   - `/mmo/ev`: embudo de analítica, validado con una lista blanca en `worker.js:59-75`.
   - `/mmo/cw`: Chicha Wars.
   - `/interno/*`: solo se llega con `stub.fetch` desde el Worker o el cron, con la cabecera `x-interno` (`world.js:1938`).

## 4. Supabase: qué se usa y qué comparten el 2D y el 3D

**El 2D y el 3D no comparten ninguna tabla de juego en Supabase:** comparten el **mismo personaje `c:<uid>` dentro del DO**. Del lado de Supabase, el MMO solo usa:

| Uso | Dónde | Tabla o servicio |
|---|---|---|
| Inicio de sesión web (2D y 3D) | `client.js:566-582`, `mundo.js:2452`; servidor en `lib.js:191` | **Supabase Auth** (`auth.users`); el cliente solo usa `auth.getSession()` |
| Skins compradas en la Mini App (solo cuentas tg) | `world.js:1034` (service role) | `skin_purchases` (lectura) |

El resto de tablas las usan el arcade, el bot, el cron y la wallet, siempre con la service role (`supabaseQuery`, `lib.js:87`):

- `profiles`
- `game_scores`
- `redemptions`
- `referrals`
- `sol_orders`
- `stars_purchases`
- `ton_credits`
- `ton_stakes`
- `withdrawal_requests`
- `tournament_awards`
- las RPC `accrue_dq*`, `redeem_dq*`, `add_duende_by_tgid` y `spend_duende`

El arcade (`js/*.js`), en cambio, sí lee y escribe directamente con la clave anon:

- `profiles` (`js/auth-manager.js:155, 228, 372`);
- `game_scores` (`auth-manager.js:328`);
- `donations` (`js/donation-manager.js:105`);
- `players` (`js/wallet-manager.js:65`).

## 5. Autoridad: servidor frente a cliente

**Lo decide el servidor (`world.js` y sus módulos):**

- vida, daño, críticos y muerte (`herir`, `danar`, `matar`; `combate.js:270` `atacar`, con el enfriamiento, el combo, la caja de alcance y los objetivos calculados en el servidor);
- habilidades, GCD, recursos, auras y lanzamientos (`combate.js`);
- monstruos: reaparición, IA, amenaza y botín (`simularMapa`, `pensar`, `matar`);
- oro, XP, niveles, compras, forja y equipo (`comprar` `world.js:3186`, que valida la cercanía del mercader, el oro y `n` acotado entre 1 y 10; `equipar`);
- misiones, logros, ranking, mazmorras, duelos y hermandades;
- pedidos y pagos: verificación en cadena y entrega manual. **No se toca.**

**Lo calcula el cliente y el servidor lo valida o lo acota:**

- **La posición x/y del propio jugador** (`mover`, `world.js:2319`). El cliente la manda y el servidor:
  - aplica un presupuesto de distancia que se recarga con el tiempo (correr + dash + 80 px);
  - acota la altura con `techoEn` (doble salto);
  - aplica los muros de mazmorra, el aturdimiento y el bloqueo;
  - si algo no cuadra, responde con `snap`.
- La orientación `f` y el estado de animación `a` (0 a 6).
- La predicción visual del golpe (`P.golpePredicho`), que es solo sonido y animación; el daño real llega en `at`.

**Solo lo hace el cliente:** el render, las partículas, el audio, la cámara y la UI.

## 6. RLS en Supabase (según los `.sql` del repo; **no se ha verificado contra la base real**)

| Tabla | RLS | Estado final previsto si se ejecutaron todos los scripts en orden |
|---|---|---|
| `profiles` | Sí (`06-profiles-lectura.sql:35`) | SELECT solo de la propia fila. UPDATE solo en las columnas permitidas (`05-auditoria-oct.sql:32`). Hay un trigger que protege las columnas de dinero (`01-blindaje.sql:283`). |
| `game_scores` | Sí | INSERT cerrado para anon y authenticated (`08-seguridad-oct.sql:35`). SELECT por columnas (`05-auditoria-oct.sql:20`). |
| `sol_orders` | Sí (`03-web-canje.sql:37`) | Sin políticas: solo service role. |
| `redemptions` | Sí (`redemptions.sql:18`) | Sin políticas: solo service role. |
| `ton_credits` | Sí (`security-hardening.sql:20`) | Sin políticas: solo service role. |
| `skin_purchases`, `stars_purchases`, `ton_stakes`, `withdrawal_requests` | Sí | Se crearon con `SELECT USING(true)` e `INSERT WITH CHECK(true)`. Los INSERT se quitan en `security-hardening.sql:32-35` y los SELECT en `05-auditoria-oct.sql:13-16`. |
| `tournament_awards` | Sí | Lectura pública por columnas (`05-auditoria-oct.sql:24`). |
| `referrals`, `donations`, `players` | **Desconocido** | **No hay CREATE TABLE ni políticas en el repo.** |
| `profiles`, `game_scores` (esquema base) | — | `supabase-schema.sql` tiene 2 líneas: el esquema base no está versionado. |

Para saber el estado real, el dueño puede ejecutar `sql/00-diagnostico.sql` (es de solo lectura) en Supabase.

## 7. Vulnerabilidades y riesgos detectados

| # | Gravedad | Dónde | Qué pasa |
|---|---|---|---|
| V1 | Media | `world.js:2319-2371` | **La posición la decide el cliente.** Dentro del presupuesto (~velocidad×1,2 + dash + 80 px) un cliente modificado puede ir siempre al máximo, colocarse donde los monstruos no llegan o retroceder perfecto entre golpes. No es un teletransporte, pero tampoco es física autoritativa. |
| V2 | Media (disponibilidad). **Hibernation API descartada el 8-dic-2026:** el tick de 100 ms (`setInterval`, `world.js:1074`) mantiene vivo el DO mientras haya alguien en línea y se apaga solo con 0 jugadores (`world.js:445`), así que hibernar no ahorraría nada | `world.js:353` (`servidor.accept()`), `worker.js:83` | Un solo DO para todo el mundo (2D + 3D + Chicha Wars) y **sin la Hibernation API**: el DO cobra tiempo de pared mientras haya un socket abierto, y una excepción o un bloqueo del bucle afecta a todos. |
| V3 | ✅ Resuelta en la Fase 1 (17-nov-2026, sin publicar) | `world.js` `simularMapa` / `monstruosDe` | Antes la foto enviaba **todos los monstruos** del mapa a cada jugador, sin filtro por distancia. Gasta ancho de banda y además revela posición y vida de los monstruos fuera de pantalla (wallhack de información). |
| V4 | ✅ Resuelta y publicada (2-dic-2026) | `functions/api/lib.js` | `igualesTiempoConstante` compara el HMAC de `initData`, la firma del ticket de partida y `x-interno`. |
| V5 | Baja (a medias, publicado el 2-dic-2026) | `lib.js` (`claveInterna`, `internoAutorizado`) | Ya se compara en tiempo constante y admite `INTERNAL_SECRET`, pero **no hay que definirlo** hasta que `telegram-bot.js` use `claveInterna(env)`. Sin él, `x-interno` **reutiliza `TELEGRAM_BOT_TOKEN`**. Hoy `/interno/*` no se puede alcanzar desde fuera, pero si una ruta nueva reenviara la petición original al DO, el token del bot pasaría a ser la llave de admin. |
| V6 | Baja | `world.js:618` | `initData` de Telegram válido durante 24 h: hay ventana de repetición si se filtra un enlace con `#tgWebAppData`. El cliente ya filtra los `initData` ajenos (`client.js:46-50`). |
| V7 | Baja | `world.js:115-122`, `client.js` (token `inv`) | La cuenta de invitado depende de un token en `localStorage`. Un XSS o un dispositivo compartido equivale a robar la cuenta. No se encontró XSS: los `innerHTML` con datos del servidor usan `esc()`. |
| V8 | Media (depende de la BD real) | `skin-purchases.sql:18-22`, `stars-purchases.sql:18-22`, `ton-stakes.sql:22-26`, `withdrawal-requests.sql:22-26` | Crean políticas abiertas (`USING(true)` / `WITH CHECK(true)`). Solo quedan cerradas si **después** se ejecutaron `security-hardening.sql` y `05-auditoria-oct.sql`. Si alguien vuelve a ejecutar un script viejo, se reabren. |
| V9 | Media (desconocido) | `js/donation-manager.js:105`, `js/wallet-manager.js:65`, tabla `referrals` | Escrituras y lecturas con la clave anon sobre tablas sin RLS versionado. (Las donaciones no se tocan: solo se señala.) |
| V10 | Baja | `redeemable-balance.sql:34, 63` | Define `accrue_dq` y `redeem_dq` como `SECURITY DEFINER` **sin `search_path`**. `01-blindaje.sql:173-209` las redefine bien, pero si alguien vuelve a ejecutar el script viejo después, se pisa el arreglo. Mismo patrón que V8: hay scripts antiguos en `sql/` que deshacen el blindaje. |
| V11 | ✅ Resuelta (las páginas de prueba están en `.assetsignore` y dan 404) | `wrangler.toml` (`[assets] directory="."`) + `.assetsignore` | Es una lista negra: cada archivo nuevo en la raíz se publica. Hoy quedan visibles páginas de prueba como `prueba_kenney.html` y `prueba_modelo.html`. |
| V12 | Info | `world.js:154-160` | Si el DO se reinicia, se pierden hasta 60 s de progreso (está documentado y es aceptado). |

## 8. Encaje de las fases 1-4 (ver el plan presentado en el chat el 17-nov-2026)

- **Corrección de premisas:**
  - el multijugador va por el WebSocket del DO, no por Supabase Realtime;
  - los personajes viven en el storage del DO, no en tablas de Supabase.
- **La autoridad nueva va en `world.js` y sus módulos** (por ejemplo `functions/mmo/criaturas.js`, mezclado igual que `combate.js`), no en RPC `SECURITY DEFINER`.
  - Una RPC de Postgres no ve el estado en tiempo real del combate (vida del monstruo, posición, amenaza), que vive en la memoria del DO.
  - Solo tendría sentido para un espejo de solo lectura (bestiario público o ranking), escrito por el DO con la service role.
- Antes de cada fase, pasar `node tools/verificar.mjs` (arnés incluido). Para probar en el navegador: `node tools/mmo_local.mjs` y abrir `http://localhost:8787/mmo/` con el sonido en `0`.

## 9. Registro de fases

- **Fase 1 (17-nov-2026), hecha en local y SIN publicar (falta subir el `?v=`):**
  - foto 2D con los monstruos filtrados por distancia (`monstruosDe`, cierra V3);
  - correcciones de posición numeradas, con `corregir()` y `mv.sq`.
  - Ya existían y no se tocaron: el timestep fijo a 60 Hz, la interpolación, el culling y el filtro de jugadores.
  - Pruebas: `pruebasFotoYReconciliacion` en `tools/arnes_mmo.mjs` (arnés: 1529 bien, 0 mal) y `verificar.mjs` en verde. En el navegador, con `mmo_local`, se comprobó que el monstruo entra y sale de la vista y que el snap se reconcilia.
  - Para publicar: `node tools/version.mjs 394` (porque cambió `mmo/js/client.js`), luego `verificar` y el resto del flujo de publicación.
  - Hibernation API (V2): **no se hizo**. Toca todas las sesiones y temporizadores en memoria del DO, así que conviene hacerla como una tarea aparte.
- **Fase 2 (17-nov-2026), hecha en local y SIN publicar: el modelo de criaturas.**
  - **No hay tabla SQL, a propósito.** Las criaturas viven en el personaje (`c.cri`), dentro del almacenamiento del DO, como la bolsa o las mascotas. Supabase no participa: la autoridad es `world.js`.
  - **Formato:** `c.cri = { v, sig, l: [{ i, k, nv, xp, a, t }], eq: [ids] }`.
  - **Modelo y topes:** en `mmo/js/data.js` (`CRIATURA_MAX=24`, `CRIATURA_EQUIPO=3`, `criaturaCapturable`, que deja fuera a los jefes, `nombreCriatura` y `normalizarCriaturas`).
  - **Servidor:** en `functions/mmo/criaturas.js`.
    - `criaturasDe` normaliza una sola vez por objeto (`WeakSet`), así un personaje viejo, una copia restaurada o datos rotos nunca llegan a las reglas.
    - `darCriatura(s, k, nv)` es la entrada que usará la captura de la Fase 3.
    - El mensaje `{ t: 'cri', a: 'ver'|'apodo'|'soltar'|'equipo' }` se despacha en `world.js` (`case 'cri'`). El apodo pasa por `limpiarNombre` y por el filtro de groserías.
  - **Red:** la lista se envía una vez después de `bienvenido` (solo en 2D) y luego en cada cambio. **No** va en `datosPropios`, porque `actualizarYo` se llama en unos 100 sitios.
  - **Cliente:** todavía no muestra nada; la UI llega en la Fase 4. El 3D tampoco recibe nada.
  - **Pruebas:** `pruebasCriaturas` en el arnés (1547 bien, 0 mal) y `verificar` en verde. Con `mmo_local` se comprobó que darCriatura, el apodo y el guardado funcionan.
  - **Para publicar:** subir el `?v=` (cambiaron `data.js` y `client.js`).
- **Fase 3 (17-nov-2026), hecha en local y SIN publicar: captura autoritativa.**
  - **Contexto:** el combate ya era autoritativo (`combate.js`) y no se tocó. La captura es nueva.
  - **Cliente:** solo manda `{ t: 'capturar', id }`. La tecla **C** apunta al objetivo, o al monstruo debilitado más cercano.
  - **Servidor** (`criaturas.js`, `capturar`). Valida:
    - que sea una zona abierta (no el pueblo, ni mazmorras, ni la torre, ni el coliseo);
    - que el monstruo esté vivo y sea capturable (ni jefe, ni especial `o.ex`, ni de mazmorra, ni mundial);
    - que esté a menos de 150 px (230 px en vertical, por los que vuelan);
    - que le quede menos del 35 % de vida;
    - que no pase en más de 3 niveles al jugador;
    - que al menos el 50 % del daño recibido sea del jugador (no se roban capturas);
    - que haya hueco en la colección;
    - que hayan pasado 6 s desde el último intento.
  - **El dado lo tira el servidor:** `probCaptura`, en `data.js`, entre 5 % y 85 %. Todas las reglas están en `CAPTURA`, en `data.js`.
  - **Resultado:**
    - Éxito: el monstruo sale del mapa (`md` con `fuera`) **sin XP ni oro** y entra a `c.cri` con `darCriatura`.
    - Fallo: el monstruo se enfada con el jugador (sube su amenaza).
    - En los dos casos, todo el mapa recibe `{ t: 'capt', id, p, ok }`; el cliente lo muestra con partículas, texto flotante y un tono de Web Audio.
  - **Pruebas:** `pruebasCaptura` en el arnés (1565 bien, 0 mal) y `verificar` en verde. En `mmo_local` se probó la tecla C de verdad: el monstruo pasa a la colección y sale «¡Capturado!».
  - **Pendiente para la Fase 4:** el botón táctil (en el celular aún no se puede capturar), la ventana de la colección y el equipo.
- **Fase 4 (17-nov-2026), hecha en local y SIN publicar: juice, UI de criaturas y audio.**
  - **Ventana «Criaturas»** (`m-cri` en `mmo/index.html`; `abrirCriaturas` y `pintarCriaturas` en `client.js`):
    - se abre con la tecla **U** o con el botón 🐾 de la barra;
    - tiene una sección de equipo (n/3) y otra de colección (n/24), con el retrato pixelado del monstruo (`retratoMon`, en caché como data URL);
    - botones Equipo/Quitar, Apodo (`prompt`) y Soltar (con `confirm`). Cada uno solo manda `{ t: 'cri', ... }`; la lista se actualiza con la respuesta del servidor.
  - **Emojis:** las ventanas pasan por `limpiarEmojis`, que los quita a propósito. Dentro de las ventanas no hay que usar emojis como marca.
  - **Botón táctil de la red** (`t-red`, SVG, junto al chat):
    - solo aparece cuando hay presa: un monstruo debilitado, que no sea jefe ni especial, al alcance, en zona abierta (`hayPresa` / `pintarRed`);
    - queda atenuado durante la espera de 6 s.
    - `pintarRed` se llama cada 100 ms **por tiempo**, no con `frame % N`: con 2 o 3 pasos de física por cuadro (30 o 20 FPS), un múltiplo fijo podía no caer nunca en un cuadro dibujado. Ojo: `frame % 3` del minimapa tiene el mismo riesgo latente (no se tocó).
  - **Juice:** la red vuela del jugador al monstruo (220 ms, sobre una copia fija de su posición, porque el `md` lo borra antes). Al llegar:
    - si entra: destellos dorados, «¡Capturado!», hit-stop de 70 ms, sacudida y vibración;
    - si se escapa: hilos grises y «¡Se escapó!».
  - **Audio:** tres tonos nuevos sintetizados con Web Audio en `TONOS` (`red`, `captura`, `escapa`), sin archivos nuevos. Respetan `dq_mmo_sonido`.
  - **Pruebas:** `verificar` en verde (arnés 1565 bien, 0 mal). En `mmo_local`, en PC y en celular (375×812), se comprobó: la tecla C, la ventana con retratos, el cambio de equipo que persiste al recargar, el botón táctil que aparece, captura y se atenúa, y que se oculta sin presa.
  - **Ojo, para probar:** con el panel del navegador oculto, `requestAnimationFrame` no corre y el HUD no se actualiza. `window.__dq` (solo en `localhost`) ahora expone también `capturar`, `pintarRed` y `abrirCriaturas`.
  - **Para publicar:** `node tools/version.mjs 394` (cambiaron `data.js`, `client.js` e `index.html`), luego `verificar`, commit y push, después `humo_produccion` y la fila en `HISTORIAL-DUENDE.md`.
  - **Quedan fuera:** que el equipo te siga en el mapa (visible para los demás: va en `infoApariencia` / `difundirApariencia`), las criaturas en el 3D y la Hibernation API (V2).
- **v395 (17-nov-2026), publicada: cuenta rápida con correo.**
  - `js/cuenta.js` (`formCuenta` / `abrirCuenta`): solo correo + contraseña; el usuario sale del correo. La usan CLASSIC (`pintarCuenta`), ORIGINS (`cuentaAqui`: pantalla de carga, avisos y tienda) y Chicha Wars (`data-dq-cuenta`).
  - Un solo cliente Supabase por página: `window.__dqSb`. En Telegram, ORIGINS sigue con el camino viejo por `/mmo/#cuenta`.
  - Pendiente del dueño: `/mundo/` en las Redirect URLs de Supabase y probar a crear una cuenta real.
- **v396 (17-nov-2026): mundo vivo en el 2D, por los comentarios de los jugadores** («el mundo se ve vacío», «falta contenido, NPC y gráficos», «el ranking no refleja el 2D y el 3D»). Mismo método por fases.
  - **Fase 0 (auditoría):** las 10 zonas abiertas del 2D tenían 0 NPC, 4-5 plataformas a una sola altura y nada que se moviera aparte de los monstruos. El ranking de niveles ya era uno solo (mismo personaje `c:<uid>`), pero no se notaba: el 3D abría en «Semana» y ninguna fila decía dónde juega cada uno.
  - **Fase 1 (ranking único):** `c.modos` (bits: 1 = 2D, 2 = 3D) se apunta al entrar (`world.js`, junto a `entrar3d`/`entrarMapa`) y va como 5.º campo de la fila de `ranktodos.js`. `rkFila` añade `m` (dónde juega) y `on` (en línea ahora, por `porUid`). Los dos clientes lo pintan con `marcaModo` y la nota `NOTA_RANK_UNICO`; el 3D abre en la pestaña «Nivel».
  - **Fase 2 (vecinos):** `mmo/js/vecinos2d.js` (datos compartidos) y `functions/mmo/vecinos2d.js` (autoridad). Hay 2 vecinos por zona, con cadenas de 3 encargos (caza de un monstruo de la zona, caza libre o el jefe).
    - Flujo: hablar acepta → cazar en SU zona abierta avanza (`progresoVecinos`, desde `progresoTarea`) → volver a hablar cobra.
    - El servidor valida la cercanía (`VECINO_DIST` + 60), el nivel y que no se cobre dos veces. El premio está en `premioVecino`.
    - Progreso: `c.v2 = { idEncargo: numero | true }`. Mensaje: `{ t: 'v2', a: 'hablar', id }`. Respuestas: `v2` y `v2fin`.
    - Cliente: `dibujarVecinos` (con ❗, ❔ o ⭐ encima), su campamento (`campamentoVecino`: toldo, petate y fogata, para no confundirlo con un monstruo), la ventana `m-vec` y los puntos en el minimapa.
  - **Fase 3 (gráficos):**
    - Cornisas: un piso alto por zona (`CORNISAS` al final de `data.js`: ~78 px sobre cada plataforma media). Se llega con doble salto. Las ven igual el cliente y el servidor (`sueloEn`, `techoEn`).
    - Vida del ambiente en `fondo2d.js` (`VIDA`, `vidaCielo`, `vidaSuelo`, `vidaAire`): aves, murciélagos, cóndores, peces al fondo, luciérnagas, mariposas, hojas, brasas, burbujas, esporas, nieve, polvo y animalitos de suelo.
    - No tiene estado y se calcula en función del tiempo. Con el modo ligero hay menos.
  - **Fase 4 (retención):** la primera criatura del equipo te sigue por el mapa y los demás la ven con su apodo.
    - Servidor: `cc = [tipo, apodo]` en `infoApariencia`, `companeroDe` y `refrescarCompanero` en `criaturas.js`.
    - Cliente: `dibujarCompanero`.
  - **Pruebas:** arnés con `pruebasRankUnico`, `pruebasVecinos2d` y `pruebasCompanero` (1583 bien, 0 mal). En Chrome sin ventana, con `mmo_local`, se probó todo el ciclo de los vecinos y se sacaron fotos de 8 zonas (vertical y horizontal).
  - **Siguiente:** hechos después el pedido del día (v437), las vasijas (v438) y la criatura que te sigue en el 3D (v434). Queda: agua y escaleras en el 2D.
- **v397 (17-nov-2026): ranking fuera del juego y más juegos en la portada** (el dueño: «en Telegram /ranking no sale nada», «en la web no sale ningún ranking», «no hay opción para ver más juegos»).
  - Causa: `/ranking` del bot y el ranking de la portada leían solo `game_scores` del arcade, que está vacío. El ranking real es el del MMO (`ranktodos.js`).
  - `rkTop(n)` y `rankPublico()` en `ranktodos.js`. Ruta pública `GET /mmo/rank` (`world.js` `_fetch`; `worker.js` la cachea 30 s en `caches.default`; añadida a `run_worker_first`; también en `mmo_local`). Devuelve `{ tot, on, nv: top 20 niveles con m/on, sem: top 10 XP de la semana }`. Nada privado: lo mismo que ya se ve dentro.
  - `/interno/tops` añade `nv` (top 10) y `tot`. `handleRanking` del bot muestra el top 10 de niveles 2D+3D (con 🟢 si está en línea), y debajo el top 3 del arcade solo si hay partidas.
  - Portada: pestañas Niveles 2D+3D / Esta semana / Arcade (se pide al acercarse a la sección); fila «Más juegos del duende» con Chicha Wars y Arcade; el menú dice «Juegos» (#juegos).
- **v398 (21-nov-2026): cuenta unificada y recordatorio a invitados** (el dueño: «que se registren desde donde están, no que los mande a Telegram o al 2D»).
  - ORIGINS: `cuentaAqui` abre siempre `abrirCuenta` de `js/cuenta.js`, también dentro de Telegram (se quitó `irACrearCuentaClassic`); `iniciarSesion` de la tienda ya no es `null` en Telegram. Si Telegram no verifica al jugador, el `hola` cae a la sesión web (igual que antes).
  - Arcade (`game.html`): `showAuthModal` de `js/auth-manager.js` usa `window.__dqAbrirCuenta` (módulo en `game.html`); el formulario viejo solo queda si el módulo no carga.
  - `recordarInvitado(op)` en `js/cuenta.js`: franja arriba con «Crear cuenta» / «Luego». Primera a los 3 min, luego cada 10 min, máx. 4 por visita; también al subir a `RECORDAR_NV`. Se salta con ventanas abiertas, en combate o muerto. CLASSIC y ORIGINS la crean una vez (`recInv`).
  - Modo Dios: no hay código secreto, a propósito. Dueño = `ADMIN_TG_ID` y las cuentas vinculadas a ese duende (`c.vinc`); moderador = uids `web:<uuid>` o `tg:<id>` en el secreto `MMO_ADMINS`.
- **v399 (21-nov-2026): una sola cuenta en Telegram y Chrome, y Modo Dios en el 3D** (el dueño: «entro desde Telegram y en Chrome es como una cuenta nueva», «no tengo cómo activar el modo dios»).
  - **Causa:** fuera de Telegram no hay `initData`, así que el navegador entraba como invitado. Además ORIGINS (lo que abre el bot) no tenía panel de dios: solo CLASSIC (F2).
  - **Llave** (`functions/mmo/llave.js` + `js/llave.js`):
    - En Telegram, `{ t: 'llave' }` (solo con `s.authK === 'tg'`) da un código de 32 hex de un uso, válido 15 min y guardado solo en memoria.
    - El navegador abre `/mundo/#llave=...`, el `hola` lleva `{ k: 'llave', cod }` y recibe `llaveOk { tok }`, que se guarda en `localStorage dq_dt`.
    - Después el `hola` lleva `{ k: 'dt', tok }`.
    - En el storage solo va `dt:<sha256>` → `{ uid, t }` y `dtl:<uid>` (máx. 5). Caduca a los 120 días sin uso. `llaveCerrar` borra todos y expulsa esas sesiones.
    - **Riesgo:** el mismo que el token de invitado (V7).
  - **Modo Dios en ORIGINS** (`mundo/js/dios3.js`): F2 o Ajustes → «Modo Dios». Tiene poderes, jefe mundial, anuncio, jugadores, pedidos y moderación, y usa los mismos mensajes `dios`. Al entrar sale un aviso si eres dios.
  - **Pruebas:** `pruebasLlave` en el arnés.
- **v401 (22-nov-2026): todo en duendequest.com.**
  - TON Connect (manifiesto y `manifestUrl`) pasó al dominio oficial.
  - Las PÁGINAS de workers.dev se mudan solas: `functions/api/mudanza.js` responde 301 a robots, HEAD y a quien ya pasó sin nada guardado (cookie `dqm=0`); a un navegador le da una página puente que lee su `localStorage` (`dq_*`, `dq3_*`, `cw_*`, sesión `sb-*`) y salta a `/mudanza#paquete`. `mudanza.html` lo guarda sin pisar nada, solo si la visita viene del dominio viejo, y sigue a la misma ruta con sus parámetros y #hash.
  - No se redirigen `/api/*`, `/mmo/ws` ni los archivos de workers.dev (webhooks y clientes abiertos).
  - `run_worker_first` (wrangler.toml) ahora lista también las páginas: **una página nueva hay que añadirla allí** en todas sus formas. Lo comprueba `tools/arnes_mudanza.mjs` (dentro de `verificar`); de punta a punta en producción: `node tools/qa_mudanza.mjs`.
- **v402 (22-nov-2026): paleta global «Esmeralda y oro místico».**
  - Fuente única: `css/tema.css` (`--primary`, `--secondary`, `--accent`, `--bg-dark`, superficies, texto, estados, degradados y brillos). No se enlaza: `node tools/tema.mjs` lo copia en cada página (`<style id="dq-tema">`) junto con el «puente» de los nombres viejos de esa página (`--bg`, `--panel`, `--pri`, `--oro`…). `verificar` falla si una copia quedó vieja.
  - Jerarquía: esmeralda = acción principal; oro = token, premios y premium; violeta = ORIGINS y rarezas. El maná, la XP de descanso y la rareza «Rara» siguen azules; el lienzo del juego y los colores de daño/clase no se tocaron; `/chicha/` y Chicha Wars conservan su morado.
  - Para comparar un cambio de colores: `node tools/fotos_paleta.mjs <carpeta>` con `mmo_local` en marcha.
- **v403 (22-nov-2026): identidad unificada, mascotas místicas e inventario vivo.**
  - **Handoff por HTTP** (`functions/api/auth.js` + `functions/mmo/llave.js`): `POST /api/auth/telegram-handoff` (initData) → OTT de un uso, 60 s, solo en memoria; `/?ott=` → `/api/auth/canje` → cookie `dq_s` (HttpOnly; Secure; SameSite=Lax). `_fetch` lee la cookie en la subida del WebSocket (solo con Origin nuestro) y el hola dice `{ k: 'ck' }`. Si el navegador ya tenía otra cuenta: 409 y el cliente pregunta. `/api/auth/salir` borra el token (`dtCerrar`) y manda `Clear-Site-Data`. Esto mejora V7 para la cuenta de Telegram en el navegador (el token ya no está en `localStorage`).
  - **Unir cuentas sin código**: `{ t: 'vincProbar', tok | d }` (`vincular.js`); nunca archiva un duende con progreso (Nv > 5 o compras).
  - **Rol admin**: `ADMIN_TELEGRAM_IDS` y `ADMIN_EMAILS` dan `'mod'`; el correo solo con `emailOk` y `CORREO_CONFIRMADO=1`. Dueño sigue siendo `ADMIN_TG_ID`.
  - **Mascotas místicas**: `functions/mmo/pets-config.js` (números, solo servidor), `functions/mmo/mascotas.js` (huevo: `c.huevo`, `c.huevoDado`, `c.eclos`), `js/mascotas-ui.js` (ventana, tecla N). Van sobre `MASCOTAS` / `c.mascota`. `datosPropios` manda `huevo`, `mv` y `bmax`.
  - **Inventario vivo**: `js/vivo.js`. **Instalar**: `js/instalar.js`. **Pruebas**: `pruebasHandoff` y `pruebasMascotasMisticas` en el arnés; `tools/qa_handoff.mjs` (Chrome real contra `mmo_local`).
  - **No hecho**: memecoin en TON, correos propios, avatar subido, insignia de creador (ver `SIGUIENTE.md`).
- **v404 (22-nov-2026): gastos en $DUENDE y registro de quema.**
  - Excepción aprobada por el dueño a «los pagos son manuales»: los tres `GASTOS_DUENDE` (eclosión instantánea, nivel de mascota, protector de racha) se **entregan solos** tras la verificación en la cadena. Skins, oro y lo demás siguen igual. La verificación de pagos no se tocó.
  - `functions/mmo/gastos.js`: `gastoDisponible`, `gastoAplicar`, `gastoEntregar`, `verificarQuema`, mensaje `{ t: 'gastos' }`. Niveles en `c.petNv` (bono ×(1 + 0,10·nivel), `pets-config.js`); protectores comprados en `c.login.amuC`.
  - Los gastos no cuentan como ingreso del fondo de mTON (van a quema) ni marcan `c.compro`.
- **v405 (22-nov-2026): la primera mascota, regalada a los duendes que ya existían.**
  - `regaloMascota(c)` (tras `huevoAlEntrar`, en el hola): con cuenta, creado antes de `REGALO_PET.hasta` (`pets-config.js`) y sin ninguna mística → `huevoNacer` y queda puesta. Una vez (`c.petRegalo`). Los duendes nuevos siguen incubando su huevo.
  - `regaloAvisar`: guarda al momento; el aviso (toast con `imp`) y el destello salen a los `REGALO_PET.espera` ms. El arnés pone `hasta = 0` y `espera = 0`.
  - `js/instalar.js` pone `body.dq-franja-inst` mientras la franja está a la vista (el 2D baja sus avisos).
- **Dominio (22-nov-2026): una sola dirección y zona endurecida.**
  - `tocaMudanza` también muda `www.` y `http://` (son otros orígenes); `mudanza.html` acepta esas procedencias. `HSTS` y `HOST_WWW` en `functions/api/dominio.js` (`_headers` lleva la misma cabecera a mano; el arnés de mudanza lo comprueba).
  - `worker.js` responde `/.well-known/security.txt` y `/favicon.ico` (están en `run_worker_first`). `[observability]` activo: registros en el panel.
  - En el panel: TLS mínimo 1.2, DNSSEC, DMARC en reject y Email Routing (`contacto@duendequest.com` reenviado al Gmail del dueño; el dominio recibe pero no envía correo). «Always Use HTTPS» sigue apagado a propósito hasta el 23-dic-2026 (ver `SIGUIENTE.md`).
  - Las herramientas con Chrome sin ventana se identifican como «Headless» y el servidor las trata como robot (301 sin puente): para probar la mudanza hay que poner un User-Agent normal.
- **v406 (22-nov-2026): gameplay en la portada, recorrido del jugador primero y plan por fases.**
  - `#juegos` de `index.html`: dos `video.juego-vid` (`assets/video/gameplay-3d.mp4` y `gameplay-2d.mp4`, hechos con `tools/promo/gameplay_web.sh`); el guion del final de la página los carga al verse y los pausa al salir.
  - `js/portada-orden.js` ordena la portada al cargar (el HTML es solo el orden sin JavaScript): gameplay → 3 pasos → el juego → token → resto.
  - **Seguridad F1–F8: publicada el 2-dic-2026** (el dueño ya ejecutó `sql/09`; `sql/10` no parecía aplicado al comprobarlo desde fuera). Orden y detalles en `SIGUIENTE.md`. La CSP vive en `_headers` y en `worker.js`: un origen externo nuevo va en los dos.
- **v407 (2-dic-2026): armaduras propias para Esmeralda, Rubí, Sombrío, Solar y Cósmico** (láminas del dueño).
  - 2D: `SKINS[id].hoja` (`assets/skins/anim_<id>.png`, 28 cuadros con los índices de `duende_anim`) y `img` (retrato). Se hornean con `python tools/skins2d/hornear.py [id]` desde `tools/skins2d/piezas`. Ya no existe el teñido `hue`/`sat`. Con `hoja` no se dibuja el accesorio de clase.
  - 3D: `mundo/js/skins/<id>.js` con escudo propio (`escudoClase: false`) y espada propia (`def.espada`, nuevo en `modelos.js`, solo en la katana).
  - **Rubí no tiene `usd`**: `skinVisible` la oculta en las tiendas y no crea paquete. Se entrega con el Modo Dios. Para venderla basta con poner `usd` en `data.js`; lo decide el dueño.
  - Pruebas: `node tools/fotos_armaduras.mjs <carpeta>` con `mmo_local` en marcha.
  - `GDD-TECNICO.md`: plan por fases (A: libro mayor, esquema `c.v`, Chicha Wars, validador de mensajes, firmas únicas). Es un plan; no hay nada de eso programado.
- **v408 (2-dic-2026), publicada: armas, facciones, tratos, Bloques de la Suerte y fiestas del Perú.**
  - Servidor (todo por `Object.assign`): `functions/mmo/armas.js` (pasivas de W-101…W-404), `mecanicas.js` (enemigos con mecánicas), `tratos.js`, `suerte.js`, `calendario.js`. Reglas y números en `mmo/js/data.js` (`TRATO`, `BLOQUES`, `FACCION_NV`) y fiestas en `mmo/js/calendario.js` (fecha de Lima).
  - Clientes: `js/comercio-ui.js` (2D y 3D, tecla B), `mmo/js/fiesta2d.js`, `mundo/js/fiesta3.js`, `mundo/js/armas3.js`.
  - Tratos: cuentas registradas Nv 10+, versión + 3 s + doble confirmación, revalidación y put atómico. No viajan mTON, $DUENDE, skins, consumibles, fragmentos ni la forja.
  - Bloques: Fragmentos + oro que se quema, 10 al día, `crypto.getRandomValues`, se cobra antes de tirar. Nunca con dinero real.
  - PvP: zona abierta entre facciones distintas, protección de 10 s, máx. 30 % de vida por golpe, sin pérdida de XP.
  - **Rubí ya tiene precio** (`usd: 15`): deja sin efecto lo dicho en la v407.
- **v411 (3-dic-2026): monstruos más peligrosos.** `statsMonstruo`: ataque hasta +30 % en el Nv 15 (jefes +15 %), igual por debajo del Nv 5. Guerrero sin equipo ~18 golpes contra uno de su nivel, mago ~10.
- **v412 (3-dic-2026): secretos y runas, vigías, más monstruos, gestos y clase permanente.**
  - Secretos: `functions/mmo/secretos.js` (`{ t: 'secreto', id, z }` solo dice «estoy aquí»; el servidor mira la posición). Guardado en `c.secr` (`c.sec` es de las misiones). Mensajes al cliente: `secr`, `secOk`, `chancay`. Cuy Dorado: `tickCuy2d`/`tickCuy3d`. Huaca: mapa `huaca` y portal `oculto` (los clientes no lo dibujan ni lo usan en rutas).
  - Vigías desde el Nv 15 (`VIGIA`, aviso `vigia`; `visto` ya era otra cosa). `DENSIDAD_2D` sube el máximo de monstruos.
  - Clase permanente desde el Nv 10 (`claseFija`, `c.claseOk`), salvo moderadores. Botón `b-elige` en 2D y 3D.
  - Gestos `militar`, `victoria`, `pelas`, `yakche` (con `frase`).
- **v410 (3-dic-2026): moderador por cuenta.** `regaloMod` (`armas.js`) da los cinco duendes y el rol `'mod'` a la cuenta registrada llamada `MOD_NOMBRE` con Nv ≥ `MOD_NV`; su uid queda en `regalo:mod408` y `calcularDios` lo respeta. Los demás moderadores siguen por `MMO_ADMINS`.
- **v409 (3-dic-2026): duende 2D claro, dash con esquiva y tráileres 9:16.**
  - Skins de solo contorno: `solido` en `MARIONETAS` (`marioneta.js`, `rellenarInterior`); hoy la Legendaria.
  - Estados translúcidos o inmóviles con rótulo (`rotuloEstado` en `client.js`); `estiramiento()` para saltar/aterrizar; `camAdelanto` (anticipación de cámara).
  - Dash 2D: `{ t: 'dash' }` → `dash2d` (`world.js`) pone `esqInv` (`DASH2D` en `data.js`); `herir` ya lo respeta y responde `mesq`. Solo golpes de monstruo y balas, nunca zonas ni jugadores.
  - Tráileres: `tools/promo/trailers916.mjs` (servidor propio en :8830, 2D con `?trailer=1`, 3D con GPU) y `montar_t916.py` (reutiliza `montar.py`). Guion en `promo-trailers-9x16.md`.
- **v447–v449 (8-dic-2026):** Cazador (título y botones táctiles solo en táctil), arcade con avisos de ataque de los enemigos comunes (`dibujarAvisosEnemigos`, `_estela`) y lore de la campaña (`LORE_ARCADE`, `LORE_ARCADE_FIN`, `PEDAZOS_ARCADE` en `js/engine.js`: los 5 jefes guardan los pedazos del Cántaro de `mundo/js/lore.js`).
- **v450 (8-dic-2026): monstruos de CLASSIC con el arte del duende.** `mmo/js/figura2d.js` (mapa hoja → `assets/cazador/mon/*.webp` y animación por malla del Cazador); `dibujarFiguraMon` en `client.js` cae a `dibujarHoja` si el monstruo no tiene arte o no ha cargado. Fotos: `node tools/fotos_mon2d.mjs`.
- **v454 (9-dic-2026): tienda del Duende Cazador.** Catálogo, precios y monedas solo en el servidor (`CZ_TIENDA` en `functions/mmo/cazador.js`); el juego aplica los bonos que le manda (`yo.bonos`). Comprar pide `registrado` (Telegram o correo confirmado). Las monedas no se cambian por dinero, token ni oro del MMO. Para añadir una skin: imagen en `promo/skins_cazador/<id>.webp` (misma plantilla 1208×864), `python tools/cazador_skins.py <id>` y una fila en `CZ_TIENDA.sets` + su `conjunto`.
- **v458 (9-dic-2026): pase de temporada y fondos pintados.** Un solo pase mensual para 2D, 3D y Cazador: `PASE`, `TEMPORADA` y `RETOS` en `mmo/js/data.js` (30 niveles; camino Dorado gratis al Nv 10 o con 5 retos; 3 retos MMO + 3 del Cazador por semana con `retosDelMes`). Autoridad en `functions/mmo/pase.js` (`c.pase`) y, para el Cazador, `czPase`/`czPaseVer`/`czPaseCobrar` en `functions/mmo/cazador.js` (tope 90 pts/día). UI: `js/pase-ui.js` (2D y 3D) y la pantalla `pase` de `cazador/juego.js`. Premio estrella: set `inti` (solo pase, precio 0). Fondos: `assets/fondos/hd/<estilo>.webp` (Venice, ya en espejo) como capa lejana en `fondo2d.js` (`pintado`; no en mazmorras) y en el Cazador. Sacar imágenes de Venice cuando el navegador bloquea las descargas: devolverlas como texto grande desde la página (queda en `tool-results`) y decodificarlas con Python.
- **v459 (10-dic-2026): Cazador por zonas.** `ZONAS` y `zonaDe` en `cazador/juego.js`: cada escena (cada 5 oleadas) saca solo sus especies, respetando `desde`; aviso «Zona: …» al entrar. Para añadir una especie, ponla también en alguna zona.
- **v460 (10-dic-2026): menú futurista.** `inicio/index.html`: duende hacker (`skin_tactico.png`) animado en la cabecera, terminal que escribe sola, lluvia de código y paneles con color `--c` y skin propia por juego (Origins Cósmico, Classic Solar, Cazador Esmeralda, Chicha Wars Pirata). Respaldo: `promo/respaldo-inicio-v459/`.
- **v461 (10-dic-2026): Cazador con zonas a elegir y compañero.** Pantalla `zonas`; `CZ_ZONAS`/`czZonaAbierta`/`run.z0` en el servidor (la partida se valida desde la oleada de su zona y solo con sus especies); `ZONA_JEFE`; compañero `datos.compa` (`actualizarCompa`); insignias `best_<zona>` (+1500 monedas); `czCriaturasMmo` lleva cada especie nueva a `c.cri` del 2D. Para añadir una zona: `ZONAS` + `ZONA_JEFE` en el juego y `CZ_ZONAS` en el servidor (el arnés compara).
- **v462 (10-dic-2026): 2D limpio y mundo vivo.** Barra de 4 botones + Menú en rejilla con nombres; novedades con punto rojo (`#b-nov`); misiones plegables. Lluvia de estrellas en `functions/mmo/estrellas2d.js` (`LLUVIA`, mensaje `estr`; el servidor decide dónde y paga oro, nunca mTON). `dibujarAldea` (aldeanos y gallinas, solo cliente) y Zzz de monstruos quietos. `nocheAhora` usa la hora de Lima.
- **v463 (10-dic-2026): Pase Dorado de pago.** `paseDorado` = `pa.vip` (o ya cobró Dorada ese mes). Botón «Comprar Pase Dorado» → `paseWspUrl(nombre)` (wa.me/51900877863). El dueño lo activa: Modo Dios → jugador → «Pase Dorado» (`a: 'paseDorado'`, solo dueño). Vale solo para el mes en curso.
- **v464 (10-dic-2026): Caravana del mercader en el 2D.** `functions/mmo/caravana2d.js` (`CARAVANA`, `tickCaravana`, `ex.car` para los asaltantes, `metaAsaltante` en `pensar`). Paga oro/XP a quien ayudó contra 2+ asaltantes si llega; mensaje `car`; cliente `dibujarCaravana`. Queda: horda de duendes como evento propio (hoy la horda es la de la caravana).
- **v465 (10-dic-2026): daño en área temprano y duende más vivo.** Torbellino Nv 3, Lluvia de Cuchillas Nv 5, `estallido` del sacerdote (Nv 5, tecla 9; el 3D solo muestra 8 habilidades y no la ve). Efectos `onda()`/`meteoros` y `posturaMovimiento` en `client.js`. Ojo: añadir una habilidad en medio de `HABS` mueve las teclas de las siguientes; por eso va al final.
- **v466 (10-dic-2026): Cazador fluido.** `interpolarDibujo` en `bucle` (se dibuja entre los dos últimos pasos de física; todo lo que se mueve debe estar en `entidadesMovil`), mezcla de cuadros de malla, poses del duende suavizadas (`P._rot`, `P._kAnt`) y estela de los monstruos rápidos.
- **v467 (12-dic-2026): acabado pintado en el 3D.** `DET_GLSL`/`ponBorde` (textura `assets/3d/acabado_pj.webp`, de `tools/acabado_pj.py`), contorno `ponerContorno` y degradado en `hornear`, todo en `mundo/js/modelos.js`; `ponerAcabado(FINO())` lo apaga en calidad baja. Una malla nueva con color por vértice recibe contorno sola. PNJ con oficio: `OFICIO` + `look.oficio`. Medir: `node tools/perf_mundo.mjs`.
- **v468 (12-dic-2026): metal y piel en el 3D.** Matcap `assets/3d/matcap_metal.webp` (`tools/matcap_metal.py`, de una esfera de Venice) en `DET_GLSL` (`uMatcap`/`MATCAP_TEX`) para oro y acero; piel con calidez y luz de borde; contorno de luz en piezas con `brillo` ≥ 0,6.
- **v469 (12-dic-2026): ojos vivos en el 3D.** En `DET_GLSL` el blanco y el negro casi puros quedan sin pincel y solo el blanco puro `#ffffff` se enciende (es el brillo de la pupila: los demás blancos van en marfil). Los ojos (`r.ojosP`) no llevan contorno.
- **v470 (12-dic-2026): capas que ondean.** En un traje, una capa nueva va en `K.colgar(r, K.fuera(K.G(r.cuerpo, [hombros], [inclinación])))` con sus piezas colgando hacia −y: el pivote cuenta en el máx. de 4. `animarCuelgan` sirve al duende y a las criaturas.
- **v471 (12-dic-2026): pelo de la cabeza cubo.** `partesPelo(..., cubo)` hace los peinados en bloques sobre las caras del cubo (x ±0,27, z ±0,25, arriba 0,52 en unidades de cabeza). Revisar el duende siempre también de espaldas: es como lo ve el jugador.
- **v472 (12-dic-2026): personajes de noche.** `PJ_NOCHE` (luz propia de los personajes, la pone `acabadoLuz`) y borde de luna más fuerte de noche. Probar con `?hora=22`.
- **v481 (13-dic-2026): monstruos 2D articulados.** `deformar` de `mmo/js/figura2d.js` ('camina'/'corre'/'jefe' con piernas y brazos; 'respira' quietos) y zarpazo con `o.atkT` (se pone en el mensaje `ph`). Todos los monstruos del 2D ya usan el arte del Cazador (`ARTE_HOJA`/`ARTE_PROPIO`): un monstruo nuevo necesita su entrada ahí.
- **v482 (15-dic-2026): monstruos 3D articulados.** `articularMonstruo` (modelos.js) convierte piernas, brazos y patas en `SkinnedMesh` con un esqueleto por monstruo; `articulaciones` y `r.patasJ` los doblan. Una pieza nueva de pierna/brazo se articula sola; para comparar, `?sinArt`.
- **v483 (15-dic-2026): suelo = malla.** En `mundo/js/mundo.js`, `alturaEn` es la altura de la malla dibujada (`H_MALLA`), no la fórmula (`alturaExacta`): si cambias `SEG`/`LADO` o el relieve, todo sigue apoyado en lo que se ve. El servidor sigue con la exacta (solo la usa para agua y apariciones).
- **v484 (15-dic-2026): leyendas del Perú, Diario del explorador (F7), capítulos semanales del Cántaro y meta de la comunidad.** Servidor `functions/mmo/leyendas.js`, datos `mmo/js/leyendas.js` (sin imports), ventana `js/explorador-ui.js`. Un mensaje nuevo del cliente 3D va en `recibir3d` (`functions/mmo/mundo3d.js`), no solo en el switch de `world.js`.
- **v485 (15-dic-2026): la casa del duende.** Servidor `functions/mmo/casa.js`, datos `mmo/js/casa.js`, ventana `js/casa-ui.js`. Mapa `casa` con clave `casa#<uid>` (una instancia por dueño, solo si está en línea). Un mueble nuevo: entrada en `MUEBLES` + su dibujo en `casaMueble` (`client.js`). Nada de la casa paga mTON ni se vende por dinero (todavía).
- **v486 (15-dic-2026): arma propia (Taller del Herrero).** Servidor `functions/mmo/armapropia.js`, datos `mmo/js/armapropia.js`, ventana `js/armapropia-ui.js`. Es solo aspecto (`c.ap`): nunca debe tocar el daño. Una forma nueva necesita su dibujo en `dibujarArmaPropia` (2D) y en `armaPropia3` (`modelos.js`).
- **v487 (15-dic-2026): la base (patio).** Mapa `patio` (clave `patio#<uid>`) detrás de la casa; estructuras y producción en `ESTRUCTURAS` (`mmo/js/casa.js`), servidor en `functions/mmo/casa.js` (`patio`). Una estructura nueva: entrada en `ESTRUCTURAS` (con su `x`) + su dibujo en `patioEstructura` (`client.js`).
- **v488 (15-dic-2026): arte de la base y base en ORIGINS.** Arte con Gemini en `assets/casa/` (estructuras `<id>_<nv>`, muebles `m/<id>`, `pared`, `patio_fondo`, `casa_atras`); en el 2D `arteCasa`/`tamMueble`/`tamEstructura` con el dibujo viejo de respaldo. Un mueble nuevo: su `.webp` en `assets/casa/m/` (o queda el dibujo de `casaMueble`). 3D: `mundo/js/base3.js` en `BASE3D` (`mmo/js/casa.js`); en el kit las marcas `n + 0,5` respetan el color (sin el medio, el shader de obra lo apaga).
- **v489 (16-dic-2026): enemigos 3D más duros.** Esquivar en ORIGINS se recarga en 2,4 s (`ESQ_CD_MS` en `mundo3d.js` y `ESQ_CD` en `mundo.js`: cambiar los dos juntos; con menos de 1,6 s se vuelve a poder esquivar todo). `ritmoMon3` acelera al monstruo que te saca niveles; `mitigaMon` (2D y 3D) baja más tu daño contra los superiores. Prueba: `DQ_SOLO=dif3d node tools/arnes_mmo.mjs`.
- **v490 (16-dic-2026): poderes de área y enemigos más listos.** `terremoto`, `llamarada`, `nube_veneno` al final de `HABS` (en 2D `combate.js`, en 3D `aplicar3d`; veneno con `envenenarHab`). ORIGINS muestra 9 habilidades (la 9.ª en la tecla 0, `teclaHab`): una 10.ª no saldría. Furia `FURIA_MON` y 17 arquetipos más en `combate3d.js`. Ojo al probar en el navegador: si cambias `s.rec` por `/__dev`, llama a `actualizarYo(s)` o el cliente cree que no tienes recurso.
- **v491 (16-dic-2026): especiales y furia en CLASSIC.** `functions/mmo/especiales2d.js` (`arq2d`, `especial2d`, `furia2d`, `ESP2D`) con el mismo `ARQUETIPOS` del 3D: un monstruo nuevo en `ARQUETIPOS` gana su especial en los dos modos. En pruebas que no son de combate, `o.e2En = Date.now() + 1e12` lo apaga.
- **v492 (16-dic-2026): Abismo y Cueva.** En el cliente 3D, todo límite del mundo abierto (`MUNDO.limite`) debe excluir el Abismo (`enAbismo`, x ≈ 6000) y la cueva. Un relieve nuevo no debe usar ruido por casillas sin interpolar: la regla de laderas (1,4) lo vuelve una pared de un solo sentido. Cueva: `CUEVA_REPONE_MS`/`CUEVA_NUEVA_MS` en `mmo/js/cueva3d.js`.
- **v493 (16-dic-2026): texturas pintadas de las casas 3D.** `assets/3d/obra_hd.webp` (R sillares, G tablas, B tejas, A manchas) sustituye en `vestirKit` a la textura procedural al cargar. Para rehacerla: 4 imágenes cuadradas (Gemini) y `python tools/obra_hd.py piedra madera tejas manchas` (fuentes en `tools/obra_fuentes/`).
- **v494 (16-dic-2026): jefes del Cazador y botón de la base.** Ataques de los jefes en `HAB_JEFE` (`cazador/juego.js`, por zona: `coco`, `lluvia`, `embestida`, `onda`, `abanico`); todo ataque nuevo debe avisarse antes y dejar salida. En local: `__caz.forzarHab(k)` y `__caz.ponerZona(z)`. Base 3D: `{ t: 'patio', a: 'ir' }` → `irBase3d` (`casa.js`).
- **v495 (16-dic-2026): construir donde quieras, siempre fuera de la aldea.** La base 3D va en `c.casa.b3` y cada pieza en `c.casa.pd` ([dx, dz, ry], relativo y girado con la base). Reglas en `mmo/js/casa.js` (`sitioBase`, `huecoEstr`, `BASE_DEF`); `BASE3D.x/z` ya no se usan para situar. Una estructura nueva necesita su id en `BASE_IDS` y su sitio de fábrica en `BASE3D.pos`.
- **v496 (16-dic-2026): Cazador con héroes, armas, trébol y 6 monstruos (arte del dueño).** Arte: `python tools/cazador_v496.py [h_|a_|m_|p_]` desde `promo/cazador_v496/`. Héroes = sets con `solo: 1` y `h` en `CZ_TIENDA` (solo skin); armas en `ARMAS` de `cazador/juego.js` (no bajan a un monstruo de 1 de vida); el trébol se valida con `b.tre`. Un monstruo nuevo del Cazador: `TIPOS` + `CON_IMAGEN` + `CZ_NORMALES` + su zona en los dos lados (el arnés compara). Ojo: `mon/dragon.webp` es de un jefe.
- **v497 (16-dic-2026): taller, casa por partes, bonos del día y visitas en la base 3D.** Recetas en `OBRA_MAT` y partes en `PARTES` (`mmo/js/casa.js`); los materiales de obra van en `c.casa.mt` (nunca en `c.mat`, porque el bolso solo conoce `MATERIALES`) y las partes en `c.casa.pt`. Servidor: `obra3d` y `visita3d` en `functions/mmo/casa.js`; los corazones de la casa 2D y de la base comparten `darCorazon`. Una parte nueva necesita su entrada en `PARTES` y su dibujo en `casaFuera` (`base3.js`). La base que visitas se dibuja con una segunda `crearBase3({ ajena: true })` (`BASEV` en `mundo.js`).
- **v498 (17-dic-2026): casa 3D por dentro, base bonita, tienda de fiesta, iconos de fiesta y fallos al Modo Dios.** La casa de la base son dos mallas (`B` baja y `alto`, que se esconde al entrar con `dentro`/`cortar`) y una cadena de choques con hueco de puerta (`casaDentro` en `base3.js`): un mueble nuevo necesita su constructor en `MUEBLE3D` y su sitio (pared, fondo, lado, rinc o camas) en la lista que sigue a `MUEBLE3D`. Muebles desde el 3D: `{ t: 'patio', a: 'mueble' }` → `casa(s, m, true)`. Tienda de la fiesta: topes por día en `c.ttDia` (campo `dia` del objeto). Iconos de fiesta: `tools/iconos/dibujar_fiesta.py`. Fallos de JavaScript de 2D y 3D: `errorCliente` → pestaña «Fallos» del Modo Dios. CI: `.github/workflows/pruebas.yml` (`verificar`). Los SQL viejos que reabrían políticas están en `sql/viejos/`: no se ejecutan.
- **v499 (17-dic-2026): muebles 3D con detalle.** En `MUEBLE3D` (`base3.js`) cada mueble se dibuja con `Mx(L, x, z, ry)` (`b` caja, `p` cilindro, `px` cilindro tumbado, `k` cono) en coordenadas propias con +z hacia la sala; así gira bien en cualquier pared. Un mueble nuevo sigue igual: constructor en `MUEBLE3D` + su sitio en la lista de abajo. La casa propia es refugio: `refugio3(s)` (servidor) con `dentroCasa` de `mmo/js/casa.js`; `herir` y la IA 3D lo respetan (no PvP ni duelos).
- **v500 (17-dic-2026): asaltos a la base 3D.** `functions/mmo/asaltos.js`; reglas en `ASALTO` (`mmo/js/casa.js`, con `casaGeo`, `muroMax`, `muroVida`). Muro en `c.casa.mu`; la casa solo es refugio con el muro en pie. Los asaltantes son `crearEspecial3d` con `ex3.asalto = uid` y en `ia3d` van al muro si no tienen a quién morder. Probar rápido: `mundo.pedirAsalto(s)` por `/__dev`.
- **v501 (17-dic-2026): las paredes de la casa de la base paran a los monstruos** (`muroBloqueo` en `asaltos.js`, usado por `mover` de `ia3d`) mientras el muro tenga vida; desde dentro se les pega a través de la pared.
- **v502 (17-dic-2026): puerta de la casa 3D.** `puerta()`/`puertaCerrada()` en `crearBase3` (grupo `puerta` aparte de las mallas `B`/`alto`); en asaltos el servidor lleva `s.asalto.pAb` (`puertaCasa`): abierta deja pasar a los monstruos y quita el refugio.
- **v503 (17-dic-2026): trampas de púas** (`OBRA_MAT.pua`, `PUAS`/`sitiosPuas` en `mmo/js/casa.js`, `ponerPua`/`puasTick` en `asaltos.js`, `puas()` en `base3.js`, `c.casa.pu`). Retratos del Taller en `assets/casa/obra/<id>.webp` (`iconoObra` en `js/casa-ui.js`).
- **v504 (17-dic-2026): arte del Taller (Gemini).** Retratos 128×128 en `assets/casa/obra/<material>.webp` y `p_<parte>.webp`; una receta o parte nueva necesita el suyo.
- **v505 (17-dic-2026): trampas en 3D.** `mallaPua`/`golpePua`/`puaCerca`/`puasLatir` en `base3.js`; tecla E junto a un sitio (`npcCercano` tipo `'pua'`) → `{ t: 'patio', a: 'pua', i }`; `o.puaLento` frena en `ia3d`; `puasTick` también fuera de asaltos.
- **v506 (17-dic-2026): revivir en casa y casa en el mapa.** `CAMA_REV`/`camaRevivir` (`mmo/js/casa.js`); `revivir3d(s, { cama: 1 })` con `camaRev3d`/`puntoCama3d` (`functions/mmo/casa.js`); `infoPatio` lleva `cr` (espera) y `crNo` (motivo). Cliente: `botonCasaMuerte`, pin en el mapa grande y `faroCasa3` (`mundo.js`).
- **v507 (18-dic-2026): supervivencia.** `SUPERV` y `PARTES.fogata` (`mmo/js/casa.js`); `nocheMon3`, `fogata3`, `comidaX` y la acción `asado` en `functions/mmo/casa.js` (una acción nueva de la casa 3D va también en la lista de `obra3d` de `patio`). Cliente: `fogata3Fx` y el chip `supervChip` en `mundo.js`. Plan pendiente de la mezcla WoW + Minecraft + Rust: herramientas, construir por piezas, planos de jefes, cofre y bolsa al morir, base de hermandad.
- **v508 (18-dic-2026): herramientas.** `HERR`/`HERR_NV` (`mmo/js/casa.js`), `c.herr`, acción `{ t: 'patio', a: 'herr', id }`; la recolección 3D usa `herrPara(material)`.
- **v509 (18-dic-2026): piezas sueltas en la base 3D.** `PIEZAS`/`huecoPieza` (`mmo/js/casa.js`), `k.pz`; servidor `pieza`, `golpePieza`, `torresTick` (`asaltos.js`); `muroBloqueo` devuelve `f.pz` (pieza que bloquea). Una pieza nueva: entrada en `PIEZAS` + su dibujo en `lienzoPieza` (`base3.js`).
- **v510 (18-dic-2026): planos de jefes.** `PLANOS`/`PLANO_PROB` y piezas con `plano: 1` (`mmo/js/casa.js`); `darPlano` en `asaltos.js`, llamado desde el reparto de un jefe en `mundo3d.js`; `c.planos`.
- **v511 (18-dic-2026): bolsa al morir y cofre.** `BOLSA`/`COFRE_MATS` (`mmo/js/casa.js`); `soltarBolsa` (llamado en `morir`), `recogerBolsa`, `cofre` en `functions/mmo/casa.js`. La bolsa va en `c.bolsaM` (`c.bolsa` es el inventario: no confundir). Cofre en `k.cf`.
- **v512 (18-dic-2026): base de la hermandad.** Sede = base del líder; cofre común `h.cf` (tope diario de miembros en `SEDE`, `mmo/js/casa.js`); `sedeHerm`, `avisoAsaltoHerm`, `premioAyudaHerm` en `functions/mmo/hermandades.js`. Para probar en el navegador sin tocar la partida del dueño: abrir otra pestaña en `http://127.0.0.1:8787` (otro localStorage = otro duende).
- **v513 (18-dic-2026): durabilidad.** Reglas en `DUR` (`mmo/js/data.js`); servidor `functions/mmo/durabilidad.js`. El daño del arma usa `multArma(c)` (forja × rota); una pieza con `it.d <= 0` no suma en `bonoEquipo`. Se gasta solo en el 3D.
- **v514 (18-dic-2026): nivel máximo 100.** `NIVEL_MAX = 100` es el tope; lo de fin de juego (Desafíos, banda, reforjar) usa `NIVEL_FIN = 60`; el premio de chicha usa `CHICHA.nv60` (no tocar). Curva con `XP_RITMO`. Contenido 61-100: `ANCESTRAL` en `crear3d` (`functions/mmo/mundo3d.js`).
- **v515 (18-dic-2026): parcelas.** Cada base es una parcela (`PARCELA`, `parcelaChoca` en `mmo/js/casa.js`); registro en el servidor `this._parc` con claves `pc:<uid>` (`cargarParcelas`/`ponerParcela`/`parcelaPropia`/`enviarParcelas` en `functions/mmo/casa.js`). Un sitio nuevo para fundar debe pasar `sitioBase` y `parcelaChoca`. Cliente: `parc3`, `mallaParcela` y los cuadros del mapa en `mundo.js`.
- **v516 (18-dic-2026): armero y banco de forja.** `ARMERO`/`BANCO` en `mmo/js/casa.js`; `armero` y `bancoForja` en `functions/mmo/casa.js` (`k.ar`, `k.bf`). El banco usa `generarItem(nv, rMin, ranura, pesos)` y cobra antes de tirar. Las armas (`c.armas`) no son objetos: no van al armero.
- **v517 (18-dic-2026): arte de la base.** Iconos en `assets/casa/obra/` (`pz_<pieza>`, `h_<herramienta>_<nivel 1-3>`, `cofre`, `armero`, `banco`, `lingote`, `p_fogata`). Una pieza o herramienta nueva necesita el suyo. Hojas de Gemini con objetos pegados: `tools/recortar_componentes.py hoja.png prefijo n`.
- **v518 (18-dic-2026): muebles 3D con veta.** En `casaDentro` el lienzo va con `B.ao(true)`: un mueble nuevo de madera (color marrón, `esMadera`) recibe solo la veta y la oclusión; para un marrón que no sea madera pásale una marca explícita. Sombra de contacto automática para los muebles que no son de pared.
- **v519 (19-dic-2026): explanada bajo la casa y muebles modelados.** `explanada` (mundo.js) aplana el terreno bajo la casa de la base; todo lo que dependa de `alturaEn` dentro de la casa ve el piso. Un mueble puede usar un modelo de Blender con `m.mod('nombre', lx, y, lz, escala)` en `MUEBLE3D` (cae a primitivas si no está el paquete).
- **v520 (19-dic-2026): suelo pintado con Gemini.** `tools/suelo_hd.py` (fuentes en `tools/suelo_fuentes/`; `_decodificar.py` saca la imagen del texto que devuelve la página). `cargarSueloHD` en `mundo/js/terreno.js`; `?sinSueloHD` la apaga.
- **v524 (19-dic-2026): familia `muebles` en Blender.** Un mueble nuevo de la casa 3D: modelo en `tools/blender/modelos/muebles.py` (frente −Y = +Z del juego, apoyado en z = 0), `node tools/blender/construir.mjs muebles` y `m.mod('m_<id>', 0, .1, 0, 1)` en su `MUEBLE3D`.
- **v526 (22-dic-2026): historial del chat.** 80 mensajes guardados; al abrir la caja se despliega con barra (3D `#chat-log.hist`, 2D `#chat-log.abierto`) y se pliega al esconderla (MutationObserver sobre `#chat-in`). No leídos: `.nl` en el botón del chat. No vuelvas a recortar el registro a pocas líneas: la altura la limita el CSS.
- **v549 (28-dic-2026): monstruos con esqueleto.** `mmo/js/rig2d.js` (2D y Cazador): piezas de Gemini en `tools/poses/fuentes/<arte>.png` + medidas en `tools/poses/rigs.json` → `python tools/poses/piezas.py`; revisar con `node tools/poses/foto.mjs salida.png <artes>`. `mmo/js/rigs2d.js` es generado: no editarlo. Sin piezas, el monstruo sigue con la malla de `figura2d.js`.
- **v551 (28-dic-2026): cuatro patas y alas.** En `tools/poses/rigs.json`, `tipo: 'cuatro'` (celdas cabeza, cuerpo, cola, null, musloT, pataT, musloD, pataD) o `tipo: 'vuela'` (cabeza, cuerpo, ala, null, cola, pata); `espejo` voltea las piezas que Gemini dibuje mirando a la izquierda y `esc` ajusta el tamaño. `node tools/poses/foto.mjs salida.png <artes> "" 1.6` para verlos anchos.
- **v552 (28-dic-2026): cola y objeto colgante en el esqueleto de dos piernas.** En `tools/poses/rigs.json`: celda `cola` + `rab`/`colA`/`colC`/`colO`; `escC: 1` y `escP` para algo que cuelga de la mano (farol). Con pies largos, `tob` más alto (conejo .65) o la pantorrilla arrastra una rayita del empeine.
- **v553 (28-dic-2026): patas, reptil y tentáculos.** `tipo: 'patas'` (celdas cuerpo, abdomen, muslo, pata y, si hay, brazo, pinza, mano, tridente; `pt` = [x, y, x del pie] por pata), `'repta'` (cabeza, cuerpo, cola: tubos verticales rectos, barriga a la derecha) y `'tentaculos'` (cabeza, tent, vent, orbe). `python tools/poses/piezas.py <artes>` recorta solo esos. Nada magenta dentro de una pieza (ojos, luces): el recorte lo borra.
- **v554 (28-dic-2026): salto, dragones y peces.** En `rigs.json`: `brinco` (alto del salto) y `tobW` (recorta la canilla en el tobillo si la mano es ancha) para `cuatro`; celda `ala` + `alaH/alaP/alaA/alaS` en `cuatro`; `aire` en `repta`; `tipo: 'nada'` (cuerpo, mand, aleta), con las hojas hechas por `tools/poses/peces.py` desde `assets/cazador/mon`.
- **v555 (28-dic-2026): flotar, gelatina y alas en dos piernas.** `tipo: 'flota'` (cabeza, cuerpo sin brazos, brazo, aureola opcional), `tipo: 'gelatina'` (cuerpo), `gel` para una bola blanda en `cuatro` (acepta `muslo`/`pata` compartidos), y en el de dos piernas `ala` + `alaH/alaP/alaA/alaS`, `halo` (color) y `cola2`. Un monstruo morado se pide a Gemini con fondo VERDE puro: `piezas.py` lo detecta solo.
- **v556 (28-dic-2026): primeros minutos del 3D.** `NOVATO_NV` (`data.js`): por debajo es de día (`ambiente`) y `nocheMon3` no pesa. ATACAR sin alcance pone `acerca` y `pasoAcerca` lleva al duende a dar ESE golpe (uno por toque; no es AUTO). `body.primera-mision` / `segunda-mision` esconden botones; un aviso o tarjeta nueva de ambiente debe esperar con `trasMision2` o `antesMis2`. En `TUTO3` el paso 5 es la misión y el 6 las alas.
- **v557 (28-dic-2026): primeros minutos del 2D.** En `client.js`: `presaCerca`/`pasoAcerca` (mismo trato que el 3D: un golpe por toque; no si hay una vasija o un rival al lado), `antesMis2`/`trasMision2` para aplazar avisos, `cajaManana` en la ventana de Tito hasta la misión 3, y `mostrarNuevo3d` solo en el pueblo. Probar como jugador nuevo: `__dq.guia` (solo `localhost`) da el objetivo de la flecha.
- **v558 (28-dic-2026): élites raros y jugadores nuevos.** `perdona3(o, x)` en `mundo3d.js`: el élite (`ex3.raro`) y sus esbirros (`ex3.esb`) ignoran a un Nv < `NOVATO_NV` que no los atacó. Las invasiones (`ex3.ev`) siguen atacando a todos. Prueba: `DQ_SOLO=elite node tools/arnes_mmo.mjs`.
- **v559 (29-dic-2026): entrenar antes del jefe.** 2D: `entrenoDe(q)` (`client.js`) da presa, zona y nivel cuando la misión te saca 4+ niveles; la usan `objetivoGuia`, `presaCerca` y `#h-mision`. 3D: `metaMision.entreno` manda en `monMision`, y la caja plegada del celular muestra `.q-ent`. Un texto nuevo en `.q-mis` debe caber en 152 px y dos líneas (los botones empiezan en x 156).
- **v560 (29-dic-2026): metas cortas mientras subes de nivel.** `RONDA`, `nivelesQueFaltan` y `premioRonda` (`data.js`); la cuenta va en `c.ent` y la lleva `dar` (`world.js`). La XP de la ronda va por presa, no por nivel, para no acortar el camino. 2D: `entrenoDe` devuelve también el vecino (`ve`, `est`, `q`) y `saltoG` hace que ATACAR salte hacia un volador (`alVuelo`). 3D: `metaMision.sec` = la secundaria que manda la luz. Prueba: `DQ_SOLO=ronda node tools/arnes_mmo.mjs`.
- **v561 (29-dic-2026): niveles 11 al 20.** 2D: `hogarUtil` (`client.js`) es la última opción de `cercano()`: una acción nueva del botón contextual va antes que ella. `HOGAR_ENTREGA_MS` (3 s) solo con la misión principal cumplida. 3D: `guiado` en el golpe manual excluye a los jefes (`metaMision.jefe`).
- **v562 (29-dic-2026): niveles 20 al 30.** `TIRO_JEFE3` (`mundo3d.js`): el disparo de los jefes de campamento es de impacto seguro, por eso pega menos. Botones nuevos en `#botones`: en móvil vertical se ocultan solos con un enemigo fijado, salvo Mochila, Tienda y Más. Una luz pegada al suelo se hace con `charcoLuz` + `posarCharco`, no con un plano. Para medir jefes del 3D el bot debe esquivar y tomar pociones, y girar alrededor del jefe a menos de 3 m si es cuerpo a cuerpo.
- **v563 (29-dic-2026): talentos sin repartir.** `js/talentos.js` avisa en 2D y 3D; el reparto lo hace el servidor (`repartoTalentos` en `data.js`, mensaje `talento` con `auto: 1`). Al medir jefes desde el Nv 20, ponle talentos al bot (`c.tal`) o parecerán imposibles. Una tarjeta nueva del 3D que salga sola va también en la lista `ocupado` de `avisoTalentos`.
- **v564 (31-dic-2026): rodeo de obstáculos en el 3D.** `buscarRodeo` (`mundo/js/mundo.js`) solo actúa contra `solidos`/`solidosExtra`/`CASAS`, nunca en pelea ni con un PNJ al lado (`npcCercano()` es una función: con paréntesis). Un aviso o botón nuevo que tape el centro debe esperar con `enCombate3()`. En la misión plegada del celular la cuenta `n/total` debe verse siempre: el nivel va en `.q-nv` y se esconde con un objetivo fijado.
- **v565 (31-dic-2026): disparo de los jefes y campamentos limpios en el 3D.** El daño de un jefe tiene un mínimo en % de vida (`herir`, `minPct`): bajar su ataque no sirve si manda ese mínimo; para la bala de los jefes de campamento es `TIRO_MIN3`. `vacio3(cp)` (`mundo.js`) dice si un campamento se acaba de limpiar: todo lo que guíe a cazar debe saltárselo.
- **v566 (31-dic-2026): cacerías de leyenda.** `MISIONES` ya no acaba en la historia: del índice `HISTORIA_N` (40) en adelante son cacerías que se repiten (`siguienteMision`). Para saber si la historia terminó usa `HISTORIA_N`, nunca `MISIONES.length`; `LORE_MISIONES` sigue en 40. El índice puede bajar de 51 a 40 al empezar otra vuelta.
- **v567 (1-ene-2027): ancestrales en el 2D.** `ancestral2d` (`world.js`) decide si una reposición nace ancestral (`o.anc`, `o.nv`; al cliente le llega `an`). Todo lo que busque presa de misión para un Nv ≤ `NIVEL_FIN` debe saltarse los `anc`. Prueba: `DQ_SOLO=ronda node tools/arnes_mmo.mjs`.
- **v568 (1-ene-2027): jefes supremos.** Reglas en `SUPREMO` (`data.js`); `ajustarSupremo` (2D, `world.js`) y `ajustarSupremo3d` (`mundo3d.js`) cambian el jefe de normal a supremo solo si está intacto. El nombre de un monstruo en avisos y paneles sale de `nombreMon(k, anc)`. El mTON del jefe usa siempre `MONSTRUOS[k].nivel`: no lo cambies a `o.nv`.
