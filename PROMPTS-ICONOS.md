# Prompts para los iconos de Duende Quest (7-dic-2026)

> Interno (`*.md` no se publica). Para generar los iconos de la barra de acción, los consumibles y el HUD
> con una IA de imágenes (Midjourney, DALL·E / ChatGPT, Leonardo, Ideogram, Firefly...).
> Cuando los tengas, déjalos en una carpeta y pásamelos: yo los recorto, los dejo en 64×64 sin perder
> el pixel art y los pongo en el juego (2D y 3D).

## Por qué hoy se ven genéricos

- Vienen de un pack de iconos de RPG genérico (`S_Fire03`, `S_Holy09`...), iguales que en cientos de juegos.
- Dos estaban mal: el **Escudo era un libro de leyes («LAW»)** y la **Poción, una lata de bebida energética**.
  Ya los cambié por una poción roja y un escudo verde del mismo pack (v439). Pero lo ideal es que sean propios.
- Lo que hace que un icono **no** sea genérico: un **motivo propio del juego** (andino y peruano: Inti, Apu,
  Pachamama, Supay, la puna, la llama, la chicha morada, los tocapus incas, el otorongo...), una **paleta fija**
  y el **mismo marco** para toda la familia.

## 1. Estilo base (pégalo SIEMPRE al principio de cada prompt)

```
Game ability icon for "Duende Quest", a Peruvian Andean fantasy MMORPG with goblin heroes.
Hand-crafted 32x32 pixel art upscaled to 1024x1024 with crisp nearest-neighbour pixels,
1-pixel dark outline (#0b1512), limited palette of 16 colours: emerald green #1f9d6a, deep jade #0e3b2e,
Inca gold #e3b25b, sun yellow #ffd84a, terracotta #b4532a, chicha purple #6b2d8c, snow white #f3efe6.
Single centred subject filling 80% of the square, strong silhouette readable at 40 px,
light from the top-left, subtle Andean tocapu geometric pattern in the details, square composition,
plain transparent background, no frame, no text, no letters, no numbers, no watermark.
```

**Negativo** (en las IA que lo permiten, o añadido como «Avoid: ...»):

```
text, letters, words, logo, watermark, signature, blurry, gradient mesh, 3D render, photorealistic,
anti-aliasing, soft edges, drop shadow outside the icon, busy background, frame border,
generic fantasy clip-art, energy drink, modern objects, book, law, cartoon western style
```

**Consejos**

- Genera en **1:1**. Pide 4 variantes y quédate con la de silueta más clara.
- Haz **todos los de una misma clase en la misma sesión** (o con la misma «seed» o «style reference»):
  así salen como una familia.
- En Midjourney añade al final: `--ar 1:1 --style raw --s 50`. En ChatGPT pide «fondo transparente, PNG».
- Para comprobarlo, mira el icono a 40 px: si no se entiende qué es, la silueta está demasiado cargada.

## 2. Consumibles (fila de abajo: Q F G T Y)

Marco común para esta familia (añádelo tras el estilo base):
`round clay medallion background in terracotta #b4532a with a thin gold rim` (los distingue de las habilidades).

| Tecla | Archivo nuevo | Prompt (tras el estilo base) |
|---|---|---|
| Q | `pw_pocion.png` | A small round Andean clay bottle (puyñu) filled with glowing red healing potion, cork stopper tied with colourful woven Inca thread, two tiny heart-shaped bubbles rising, warm red glow. |
| F | `pw_escudo.png` | A round Inca warrior shield made of hammered gold with an emerald stepped-cross (chakana) in the centre, a faint protective emerald dome of light around it. |
| G | `pw_rayo.png` | A jagged lightning bolt striking down from a small dark storm cloud shaped like an Apu mountain peak, electric cyan and white, sparks at the impact. |
| T | `pw_fuego.png` | A goblin fist wrapped in roaring orange and gold flames, holding a small burning torch made of ichu straw, embers flying. |
| Y | `pw_montar.png` | Side view of a proud saddled llama with a colourful woven Andean saddle blanket and pompom ear tassels, mid-stride, facing right. |

## 3. HUD de arriba (mapa, inventario, tienda, más)

Marco común: `dark jade rounded-square badge #0e3b2e with a 1-pixel gold inner rim`.

| Botón | Archivo nuevo | Prompt |
|---|---|---|
| Mapa | `hud_mapa.png` | A rolled-out parchment map of the Andes with a tiny red path, a mountain peak and an Inca sun marker, slightly curled corners. |
| Inventario | `hud_bolsa.png` | A woven Andean shoulder bag (chuspa) with bright striped patterns in red, purple and gold, slightly open with a gold coin peeking out. |
| Tienda | `hud_tienda.png` | A sparkling emerald gem cut in the shape of a chakana cross, set in a small gold Inca mount, three tiny star glints. |
| Más | `hud_mas.png` | Three small round gold Inca coins in a row, each with a tiny sun face, on a dark background. |

## 4. Habilidades por clase (fila de arriba, teclas 1-8)

Cada clase lleva su **color de fondo** (añádelo tras el estilo base) para reconocerla de un vistazo:

- **Guerrero:** `background disc of deep crimson #7a1f1f with a gold rim`.
- **Mago:** `background disc of night indigo #1e1b4b with a silver rim`.
- **Sacerdote:** `background disc of warm ivory #f3e6cc with a gold sun-ray rim`.
- **Pícaro:** `background disc of dark forest green #0f2a1e with a bronze rim`.

El archivo va en `assets/items/equipo/` con el nombre de la columna (así sustituye al genérico sin tocar el código).

### Guerrero

| Habilidad | Archivo | Prompt |
|---|---|---|
| Golpe del Puma | `S_Sword15.png` | A heavy bronze Inca mace (champi) smashing down, a golden puma head roaring behind it, impact shockwave. |
| Carga | `S_Dagger03.png` | A goblin warrior's leather boot dashing forward with motion streaks and kicked-up dust, small stun stars ahead. |
| Provocar | `S_Buff14.png` | A shouting goblin face in an Inca bronze helmet with red war paint, sound waves in red bursting out. |
| Zurrar | `S_Sword07.png` | A wooden club striking a glowing magic rune and shattering it into purple shards. |
| Torbellino | `S_Wind02.png` | A spinning bronze axe leaving a circular red-gold whirlwind trail, seen from above. |
| Grito de Batalla | `S_Buff08.png` | A curved Andean pututu conch-shell war horn blowing, golden sound rings and a rising red arrow. |
| Muralla Inca | `E_Metal06.png` | A section of perfectly fitted Inca stone wall (twelve-angled stone) glowing with a protective gold aura. |
| Ejecutar | `S_Sword10.png` | A ceremonial Inca tumi knife (half-moon blade) shining red, with a small skull reflected on the blade. |

### Mago

| Habilidad | Archivo | Prompt |
|---|---|---|
| Bola de Fuego | `S_Fire03.png` | A blazing fireball with a tiny Inti sun face in its core, orange and gold flame tail flying right. |
| Helada de la Puna | `S_Ice02.png` | A burst of ice crystals over a snowy puna plateau, frosted ichu grass, pale blue and white. |
| Misiles Arcanos | `S_Magic02.png` | Three glowing violet arcane darts flying in a fan, each leaving a starry trail. |
| Hechizo de Llamita | `S_Magic01.png` | A cute fluffy baby llama inside a swirl of pink magic sparkles, a small puff of smoke. |
| Corta Conjuro | `S_Magic11.png` | A pair of glowing silver scissors cutting a purple spell thread in half. |
| Respiro del Nevado | `S_Magic04.png` | A meditating goblin silhouette in front of a snowy Andean peak, blue mana mist rising. |
| Ataúd de Escarcha | `S_Ice07.png` | A solid block of clear blue ice with a tiny goblin silhouette frozen inside. |
| Lluvia de Meteoros | `S_Fire05.png` | Three flaming meteors falling diagonally from a purple night sky with Andean stars. |

### Sacerdote

| Habilidad | Archivo | Prompt |
|---|---|---|
| Castigo | `S_Light01.png` | A beam of golden sunlight striking down from an Inti sun disc. |
| Sanar | `S_Holy03.png` | Two cupped goblin hands holding a glowing green leaf with a golden sparkle. |
| Escudo del Apu | `S_Holy09.png` | A translucent golden bubble shield with a snowy Apu mountain silhouette inside it. |
| Maldición del Supay | `S_Shadow06.png` | A grinning Supay devil mask from Andean folk dances (diablada), dark purple smoke around it. |
| Renovar | `S_Holy01.png` | A green sprouting maize plant spiralling upward with tiny healing sparkles. |
| Silencio | `S_Shadow07.png` | A closed mouth sealed with a glowing purple woven band, small crossed-out sound waves. |
| Rezo de la Pachamama | `S_Holy06.png` | Earth-mother Pachamama symbol: a round earth disc with a sprouting plant and a golden spiral around it. |
| Calma del Apu | `S_Holy08.png` | A calm mountain lake reflecting a snowy Apu peak, soft blue protective glow. |
| Resurrección | `S_Holy05.png` | A golden condor with open wings rising from a small flame, rays of light behind. |

### Pícaro

| Habilidad | Archivo | Prompt |
|---|---|---|
| Puñalada Rápida | `S_Dagger02.png` | A slim obsidian dagger thrusting forward with a quick white slash streak. |
| Tajo del Otorongo | `S_Dagger05.png` | Three jaguar (otorongo) claw slashes in green and gold, glowing combo dots below. |
| Sigilo | `S_Buff06.png` | A goblin hood half fading into dark green mist, only two glowing eyes visible. |
| Patada | `S_Dagger06.png` | A sandal foot kick (ojota) hitting a spell orb and cracking it. |
| Lluvia de Cuchillas | `S_Dagger04.png` | Five small throwing knives fanning out in a circle, silver with green trails. |
| Evasión | `S_Wind05.png` | A goblin silhouette sidestepping with three afterimages, swirling wind. |
| Paso de Neblina | `S_Shadow16.png` | A footprint dissolving into a cloud of Andean morning mist (neblina), soft grey-green. |

## 5. Cómo pasármelos

1. Guarda cada PNG con el nombre de la tabla (si sale con fondo, no importa: lo quito yo).
2. Ponlos todos en una carpeta, por ejemplo `iconos-nuevos/`, dentro de este proyecto.
3. Dime «ya están» y los redimensiono, los reviso a tamaño real en el celular y los publico.
