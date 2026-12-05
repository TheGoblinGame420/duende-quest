# Duende Quest en itch.io: guía paso a paso

Todo lo que hay que copiar está aquí. Las imágenes están en `tools/itch/kit/`.
(Para volver a hacerlas: `python tools/itch/hacer_kit.py`)

---

## Paso 1. Crear la cuenta
1. Entra a **itch.io** y pulsa **Register** (arriba a la derecha).
2. Usuario sugerido: `elduendequest` (sale en la dirección: `elduendequest.itch.io`).
3. Marca **«I'm interested in distributing content on itch.io»** (soy creador).
4. Confirma el correo que te llega.

## Paso 2. Crear la página del juego
Arriba a la derecha: flechita junto a tu nombre → **Upload new project**.
Rellena el formulario de arriba a abajo:

| Casilla | Qué poner |
|---|---|
| **Title** | `Duende Quest` |
| **Project URL** | `duende-quest` |
| **Short description or tagline** | `MMORPG gratis en 3D y 2D: vuela, caza jefes y juega con amigos, sin descargar nada.` |
| **Classification** | `Games` |
| **Kind of project** | `HTML` → luego en «Uploads» NO subas archivo (ver paso 3) |
| **Release status** | `In development` (en desarrollo: es honesto, el juego se actualiza cada semana) |
| **Pricing** | `$0 or donate` (gratis, con donación voluntaria). Precio sugerido: `$2`. Ver «Donaciones» al final. |

> Si «HTML» te pide un archivo obligatorio, elige en su lugar **Kind of project: `Downloadable`** y no subas nada: el botón de jugar va en la descripción (paso 4).

## Paso 3. Enlace al juego
Busca **«External links»** (o en la sección *Uploads* → «Add external file/link») y añade:
- Nombre: `Jugar gratis (3D)` → `https://duendequest.com/mundo/?utm_source=itch`
- Nombre: `Jugar gratis (2D)` → `https://duendequest.com/mmo/?utm_source=itch`

El `?utm_source=itch` sirve para que en `/mmostats` veas cuántos jugadores llegan desde itch.io.

## Paso 4. Descripción (copiar y pegar tal cual)

```
⚔️ Duende Quest es un MMORPG gratis hecho en Perú por un solo creador.
Se juega en el navegador o en el celular, sin descargar nada.

▶ JUGAR AHORA
• Mundo abierto 3D (ORIGINS): https://duendequest.com/mundo/?utm_source=itch
• Versión 2D en pixel art (CLASSIC): https://duendequest.com/mmo/?utm_source=itch
• En Telegram: https://t.me/duendequest_bot

Tu mismo duende sirve en los dos mundos: lo que subes en 3D lo tienes en 2D.

🐉 QUÉ PUEDES HACER
• Elegir entre 4 clases y subir hasta el nivel 60.
• Explorar 10 zonas: bosques, montañas, cavernas, ruinas y desiertos.
• Volar con tus alas sobre el mundo 3D.
• Pelear contra un jefe mundial que aparece cada media hora: todos los que estén conectados pelean juntos y todos se llevan premio.
• Entrar a mazmorras con jefes, solo o en grupo.
• Unirte a una facción y pelear contra la otra en zonas abiertas.
• Capturar criaturas, tener mascotas y armar tu equipo.
• Buscar los secretos escondidos: 10 runas y lugares que nadie te dice dónde están.
• Hora Feliz todos los días a las 20:00 (hora de Perú): +50 % de experiencia.

📱 FUNCIONA EN
Celular (Android y iPhone), PC y Telegram. Puedes empezar como invitado y crear tu cuenta después.

🛠 EN DESARROLLO
El juego recibe novedades casi todas las semanas. Cuéntame qué te gustaría ver en los comentarios.

Comunidad: https://t.me/elduende420peru
```

Abajo, en **Screenshots**, sube las imágenes `03` a `08` (y si quieres las `09-tarjeta-*`).

## Paso 5. Detalles
| Casilla | Qué poner |
|---|---|
| **Genre** | `Role Playing` |
| **Tags** (máx. 10) | `mmorpg`, `multiplayer`, `browser`, `pixel-art`, `3d`, `open-world`, `fantasy`, `free`, `mobile`, `online` |
| **App store links** | nada |
| **Custom noun** | nada |
| **Community** | `Comments` (para que la gente comente) |
| **Visibility & access** | primero **Draft** para revisarla; cuando te guste, **Public** |

**Cover image**: sube `01-portada-630x500.png`.

## Paso 6. Que se vea bonita (opcional)
En la página ya guardada: **Edit theme** (arriba).
- **Banner**: `02-banner-960x300.png`
- **Fondo**: un verde muy oscuro, por ejemplo `#0b1712`
- **Texto**: `#e5e7eb` · **Enlaces y botones**: `#ffd54a`

## Paso 7. Después de publicarla
1. **Devlog** (pestaña «Devlog» de tu página): cada vez que salga una versión, una publicación corta con 1 captura. itch.io muestra los devlogs nuevos en su portada: es la forma gratis de que te vean.
2. Pon el enlace de itch.io en la descripción de tus videos de YouTube y en la bio de tus redes.
3. Mira cuántos llegan: en Telegram, `/mmostats`, busca el origen `itch`.

## Reglas para no meterse en problemas
- No pongas precios, token ni cripto en la página de itch.io: la gente de ahí busca juegos, y los moderadores de itch ocultan las páginas que parecen promoción de cripto.
- Nada de reseñas inventadas ni de «últimos cupos».
- Solo capturas reales del juego (las del kit lo son).

## Donaciones en itch.io
1. **Pricing → `$0 or donate`**: el juego sigue gratis; itch ofrece donar al que quiera.
2. Configura cómo cobras: tu nombre (arriba a la derecha) → **Settings → Payouts**.
   - **Payment mode**: «Collected by itch.io, paid later». Itch cobra con tarjeta o PayPal y te paga a tu **PayPal**. Primero llena el formulario de impuestos (*tax interview*): eres persona de fuera de EE. UU., así que es el formulario **W-8BEN**, y tu número de identificación es tu DNI.
   - Itch tarda unos 30 días en liberar cada donación.
3. **Revenue sharing**: itch se queda con un 10 % por defecto. Puedes bajarlo hasta 0 %, aunque dejarle algo ayuda a que itch promocione tu juego.
4. Para que salga la ventanita de «Support the developer», la página tiene que tener un archivo descargable o jugable. Con solo enlaces externos no aparece; para eso hay que subir el «lanzador» (pídeselo a Claude).
5. Honestidad: la donación es solo para apoyar. No prometas premios dentro del juego a cambio, salvo que de verdad los entregues.

## Lanzador: botón «Run game» en itch.io
Archivo: `tools/itch/kit/lanzador-duende-quest.zip` (para rehacerlo: `tools/itch/lanzador/` y volver a comprimir los 4 archivos, sin carpeta).
1. Tu página → **Edit game**.
2. **Kind of project**: `HTML`.
3. **Uploads → Upload files**: sube el .zip y marca **«This file will be played in the browser»**.
4. **Embed options**: `Embed in page` · tamaño **960 × 600** · marca **Mobile friendly** (orientación *Default*) y **Fullscreen button**.
5. **Save**. Arriba de la descripción sale el botón **Run game**; los botones del lanzador abren el juego en una pestaña nueva (`utm_campaign=lanzador`).
