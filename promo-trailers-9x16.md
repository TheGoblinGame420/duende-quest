# Dos tráileres verticales 9:16 de Duende Quest (sin voz)

> Documento interno (`*.md` no se publica). Hecho el 3-dic-2026 para la v409.
> - **Formato:** 1080×1920, 30 fps, H.264 + AAC, volumen normalizado a −14 LUFS.
> - **Sonido:** cero voces; solo música original (`tools/promo/musica.py`, 150 BPM) y efectos CC0 (`audio/sfx`).
> - **Tiempos:** cada corte cae en múltiplos de 0,4 s, que es un tiempo de la música.
> - **Zona segura de textos:** y 250–1520 y 60 px a los lados (TikTok, Reels y Facebook tapan arriba y abajo).

## Cómo se generan (gameplay real, no IA)

```
node tools/promo/trailers916.mjs        # graba las tomas reales y monta los dos videos
python tools/promo/montar_t916.py       # solo vuelve a montar (con las tomas ya grabadas)
node tools/promo/trailers916.mjs 3d     # regraba solo las tomas del 3D
```

- **Grabación:** usa su propio servidor local (puerto 8830, mundo nuevo), así que no toca producción.
  - El 2D se graba en Chrome vertical a 2x.
  - El 3D se graba con la GPU a 1080×1920.
- **Quién juega:** un «director» que pulsa las mismas teclas que un jugador; el servidor sigue decidiendo el daño y el botín.
- **Salidas:** `promo/trailer_2d_9x16.mp4` y `promo/trailer_3d_9x16.mp4` (la carpeta `promo/` está fuera de git y de la web).
- **Pantalla sin HUD dentro del juego:** `/mmo/?trailer=1` y `/mundo/?trailer=1`, solo en `localhost`.
  - `&escena=boss|captura|parkour|auto` en 2D;
  - `&escena=plaza|fly|pvp|auto` en 3D.

---

## Video 1 · Mundo 2D (CLASSIC) · 21,6 s

| Tiempo | Toma real | Acción en pantalla | Texto (Segoe UI Black, blanco con borde; última línea en oro) | Sonido |
|---|---|---|---|---|
| 0:00.0–0:02.0 | `2d_gancho` | **Gancho:** el duende Rubí entra pegando al Rey Goblin gigante en el desierto; números de daño y crítico | antetítulo «DUENDE QUEST · 2D» / «¿AGUANTAS **AL REY GOBLIN?**» | 0.0 explosión (golpe de bajo), 0.4 y 1.2 impactos metálicos, 1.6 *whoosh* |
| 0:02.0–0:05.2 | `2d_skins` | Camina por el Bosque Nocturno y cambia de armadura en cada tiempo: Esmeralda → Rubí → Solar → Sombrío → Cósmico → Legendaria… | «ELIGE TU DUENDE» + chip «Esmeralda · Rubí · Solar · Sombrío · Cósmico» | *whoosh* de entrada y un «clic» de cambio de skin cada 0,4 s (7 en total) |
| 0:05.2–0:08.0 | `2d_mov` | Corre, salta, doble salto, dash hacia delante y vuelta rápida; la cámara se adelanta al correr | «SALTA, ESQUIVA **Y CORRE**» / «Doble salto y dash con esquiva» | Salto en 0.4 y 0.8, *whoosh* del dash en 1.6, salto en 2.4 |
| 0:08.0–0:11.2 | `2d_enemigos` | Pelea contra el Escudero, el Chamán que cura, el Goblin Bomba, el Berserker y el Acechador; avisos visuales antes de cada ataque | «ENEMIGOS **CON TRUCOS**» / «Escudos, curas, bombas y furia» | Bajo en 0.0, golpes en 0.8 y 1.6, muerte en 2.4, moneda en 2.8 |
| 0:11.2–0:14.8 | `2d_mundo1-3` | Tres biomas de 1,2 s cada uno: Selva, Cavernas, Acantilados (paralaje y ambiente de cada zona) | «10 ZONAS» + chip de cada bioma | *whoosh* en cada corte |
| 0:14.8–0:18.4 | `2d_jefe` | El Rey Goblin cae: hit-stop, sacudida, botín y monedas | «DERRIBA AL JEFE» / «y llévate su botín» | Bajo en 0.0, golpes, muerte del jefe en 2.6 y lluvia de monedas en 2.9 y 3.2 |
| 0:18.4–0:21.6 | fondo desenfocado | **Llamada a la acción:** icono, «DUENDE QUEST», «Juega gratis · Sin descargas», «@duendequest_bot», «duendequest.com» | (las tres capas entran escalonadas cada 0,35 s) | Bajo, botón y moneda; la música se desvanece en 1,2 s |

## Video 2 · Mundo 3D (ORIGINS) · 19,2 s

| Tiempo | Toma real | Acción en pantalla | Texto | Sonido |
|---|---|---|---|---|
| 0:00.0–0:02.0 | `3d_gancho` | **Gancho:** el duende rodeado por seis monstruos y la cámara girando alrededor | antetítulo «DUENDE QUEST · 3D» / «RODEADO. **¿Y AHORA?**» | Bajo, dos impactos y un *whoosh* |
| 0:02.0–0:05.2 | `3d_skins` | Plaza al atardecer, órbita lenta; la armadura cambia en cada tiempo | «TU ESTILO» + chip «Armaduras animadas en 3D» | Un «clic» de skin cada 0,4 s |
| 0:05.2–0:08.4 | `3d_enemigos` | Combo de golpes y habilidades en cadena, números de daño | «COMBOS **Y HABILIDADES**» | Impactos en 0.4, 1.2 y 2.8, explosión mágica en 2.0 |
| 0:08.4–0:12.0 | `3d_vuelo` | Despega con alas y sobrevuela bosque, colinas y ruinas (profundidad y niebla) | «VUELA SOBRE **EL MUNDO**» / «Bosques, montañas y ruinas» | *whoosh* de despegue, viento suave |
| 0:12.0–0:16.0 | `3d_jefe` | El jefe mundial gigante; el duende lo enfrenta | «JEFE MUNDIAL» / «Únete a todos los que estén en línea» | Bajo, golpes, explosión |
| 0:16.0–0:19.2 | vuelo desenfocado | Llamada a la acción (la misma tarjeta final) | — | Bajo, botón, moneda y desvanecido |

**Música (los dos):** chiptune original de 150 BPM en La menor (A–F–C–G). El bombo marca cada tiempo y el corte del gancho cae en el primero. No lleva voz ni letra.

**Textos para publicar (pendiente de tu visto bueno, no se suben solos):**
- 2D: «Pixel art, jefes y 10 zonas en tu navegador. Gratis y sin descargas 👉 duendequest.com #indiegame #pixelart #rpg #peru»
- 3D: «Vuela, pelea en combo y derriba al jefe mundial en 3D. Gratis en el navegador y en Telegram 👉 duendequest.com #gaming #indiegame #mmorpg #peru»

Publicidad honesta: no se promete dinero ni se inventan cifras de jugadores. En estos tráileres no aparece el token.

---

## Prompts para IA de video (Kling, Runway, Veo, Sora)

Sirven para tomas cinematográficas **extra** (fondos, intros), no para hacerlas pasar por gameplay. Si las usas, rotúlalas como «arte conceptual» o mézclalas solo en transiciones.

Añade a todos: `vertical 9:16, 1080x1920, no voices, no narration, no text, no logos, no watermark`.

### Video 2D (estilo pixel art)
1. **Gancho:** `16-bit pixel art side-scroller, a small green goblin hero in glowing ruby armor slashes a giant goblin king in a desert at sunset, big orange damage numbers pop, screen shake, crisp pixels, dynamic camera push-in, 2 seconds`
2. **Skins:** `pixel art goblin hero walking right through a moonlit forest, his armor changes color on every beat: emerald, ruby, gold sun, shadow violet, cosmic blue, flash transitions, fireflies, parallax trees`
3. **Mecánicas:** `pixel art platformer action, goblin hero runs, double jumps between stone ledges, dashes forward leaving a cyan trail, dust puffs on landing, smooth camera lead, sunrise village background`
4. **Enemigos:** `pixel art battle against goblin enemies: one with a blue shield, a shaman casting green healing, a goblin carrying a lit bomb, a red berserker, warning glyphs flash before each attack, sparks and hit flashes`
5. **Mundos:** `three quick pixel art biome shots: lush jungle with frogs and mushrooms, glowing crystal caverns, windy cliffs with eagles, parallax depth, each 1 second, whip-pan transitions`
6. **Jefe y botín:** `pixel art boss fight finale: giant goblin king collapses, freeze-frame impact, gold coins and loot burst out, level-up glow around the small hero, triumphant`
7. **Cierre:** `pixel art night sky with stars over a goblin village, soft bokeh, slow upward camera tilt, space left empty in the center for a logo`

### Video 3D (estilo low-poly colorido)
1. **Gancho:** `stylized low-poly 3D fantasy, a small goblin hero surrounded by six monsters in a forest clearing at golden hour, camera orbits fast around him, he spins with a sword, magic sparks`
2. **Skins:** `stylized low-poly 3D goblin hero standing in a village plaza at sunset, slow orbit, his armor swaps on each beat between emerald, ruby, golden sun, shadow and cosmic designs, flash cuts`
3. **Combate:** `stylized low-poly 3D action, goblin hero chains sword combos and spells, fire and ice effects, floating damage numbers, impact frames, dynamic low camera`
4. **Vuelo:** `stylized low-poly 3D, goblin hero with phoenix wings takes off and glides over forests, hills and ancient ruins, volumetric light, aerial drone shot, depth haze`
5. **Jefe mundial:** `stylized low-poly 3D, colossal world boss rises over a forest, tiny goblin heroes gather and charge, ground shockwave, epic low angle, dust and embers`
6. **Cierre:** `stylized low-poly 3D sky above a fantasy world at dusk, clouds drifting, slow push-in, empty center space for a logo`

---

## Mapa del sonido (para editar a mano en CapCut o Premiere)

- **Pisadas:** suaves en cada tiempo cuando el duende camina (no van en la mezcla automática para no ensuciar el ritmo).
- **Dash:** un *whoosh* corto (`corte2`) justo en el cuadro en que empieza la estela cian.
- **Impactos:**
  - metálicos (`golpe`) en el golpe del jugador;
  - el bajo (`explosion`) solo en los cortes importantes: gancho, enemigos, jefe y llamada a la acción.
- **Monedas y botín:** `moneda` en cuanto salen las monedas; dos seguidas si es un jefe.
- **Rugido o muerte del jefe:** `muerte` en el cuadro en que cae.
- **Cambio de skin:** `boton` en cada cambio, a 0,4 s.
- **Final:** la música se desvanece en 1,2 s bajo la tarjeta final.
