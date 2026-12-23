# SPEC pacman/01 — Pac-Man: juego jugable con ranking

> **Estado:** Draft
> **Depende de:** SPEC 05, SPEC 06, SPEC 07
> **Fecha:** 2026-12-23
> **Objetivo:** Hacer jugable Pac-Man en `/juegos/pacman/jugar`, con un motor propio en TypeScript, el laberinto y los cuatro fantasmas del original, y su ranking global.

## Por qué existe esta spec

Pac-Man está en el catálogo como PRÓXIMAMENTE y es el único juego de la categoría Laberinto. No hay código de referencia: esta spec define las reglas del arcade de 1980 con valores concretos y las suma al contrato y al ranking existentes. Es el primer juego con enemigos que persiguen al jugador.

Es la primera de dos etapas. Aquí queda una partida completa; `SPEC pacman/02` agrega las frutas, la vida extra y los detalles finos del original.

## Alcance

**Dentro:**

- Motor de Pac-Man en `games/pacman/`, sin React ni dependencias nuevas.
- Laberinto original de 28×31 casillas, con 240 puntos y 4 píldoras de poder.
- Control con flechas o WASD; el giro pedido se aplica en el primer cruce que lo permita.
- Túnel lateral que une los dos lados.
- Cuatro fantasmas, cada uno con su forma de perseguir, que alternan persecución y dispersión.
- Píldoras de poder: los fantasmas se asustan y valen 200, 400, 800 y 1.600 puntos.
- Fantasma comido: sus ojos vuelven a la casa y revive.
- 3 vidas; la partida termina al perder la última.
- Niveles sin fin, con las velocidades y los tiempos del original hasta el 21 y más rápidos después.
- Aspecto neón con la paleta de Arcade Vault, dibujado en canvas.
- Fila de Pac-Man en la tabla `games`, que habilita su ranking.
- Registro en `games/registry.ts`: el juego deja de mostrarse como PRÓXIMAMENTE.
- Eliminación de la escena de Pac-Man de `components/previews/`, que queda sin uso.

**Fuera de alcance, cubierto por `SPEC pacman/02`:**

- Frutas y vida extra.
- Salida de los fantasmas según los puntos comidos.
- Blinky más rápido cuando quedan pocos puntos.
- Fantasmas lentos en el túnel y cruces donde no pueden subir.
- Pausa de Pac-Man al comer y giros anticipados.

**Fuera de alcance, no previsto:**

- Controles táctiles y gamepad.
- Sonido.
- Verificación de partidas en el servidor.
- Tests automatizados.
- Escenas entre niveles, otros laberintos y dos jugadores.
- La pantalla rota del nivel 256.

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`     | `title`   | `max_score` |
| -------- | --------- | ----------- |
| `pacman` | `Pac-Man` | 1000000     |

El valor sirve para las dos etapas. El juego no tiene un máximo exacto, pero sí un máximo por nivel:

| Concepto                                | Cuenta                               | Puntos  |
| --------------------------------------- | ------------------------------------ | ------- |
| Puntos y píldoras                       | 240 × 10 + 4 × 50                    | 2.600   |
| Fantasmas, en niveles con susto         | 4 × (200 + 400 + 800 + 1.600)        | 12.000  |
| Niveles con susto                       | 1 a 16 y 18: 17 niveles × 12.000     | 204.000 |
| Frutas, niveles 1 a 12 (`pacman/02`)    | 2 × 14.800                           | 29.600  |
| Frutas, cada nivel desde el 13 (`/02`)  | 2 × 5.000                            | 10.000  |
| **Completar `n` niveles, con `n ≥ 18`** | Solo esta etapa: `2.600n + 204.000`  |         |
|                                         | Con `pacman/02`: `12.600n + 113.600` |         |
| **70 niveles perfectos**                | Con `pacman/02`                      | 995.600 |

En el nivel 70 los fantasmas van al 144 % y Pac-Man al 90 %, así que ninguna partida legítima llega al tope.

### Archivos

```
games/
  pacman/
    index.ts          exporta el GameModule
    engine.ts         bucle, estado, entrada, reglas y fin de partida
    maze.ts           mapa y consultas de casillas
    ghosts.ts         objetivos, elección de dirección y casa
    draw.ts           dibujo del laberinto y de los personajes
    constants.ts      medidas, tiempos, velocidades, puntos y colores
```

### Contrato

Sin cambios en `games/types.ts`. `initialHud` es `{ score: 0, lives: 3, level: 1 }`.

En el HUD, NIVEL es el laberinto en curso, sin tope. VIDAS incluye la que está en juego.

### Laberinto

`#` muro, `.` punto, `o` píldora, `_` pasillo sin punto, `-` puerta, `H` interior de la casa. Son 28 columnas y 31 filas:

```
     0         1         2
     0123456789012345678901234567
 0   ############################
 1   #............##............#
 2   #.####.#####.##.#####.####.#
 3   #o####.#####.##.#####.####o#
 4   #.####.#####.##.#####.####.#
 5   #..........................#
 6   #.####.##.########.##.####.#
 7   #.####.##.########.##.####.#
 8   #......##....##....##......#
 9   ######.#####_##_#####.######
10   ######.#####_##_#####.######
11   ######.##__________##.######
12   ######.##_###--###_##.######
13   ######.##_#HHHHHH#_##.######
14   ______.___#HHHHHH#___.______
15   ######.##_#HHHHHH#_##.######
16   ######.##_########_##.######
17   ######.##__________##.######
18   ######.##_########_##.######
19   ######.##_########_##.######
20   #............##............#
21   #.####.#####.##.#####.####.#
22   #.####.#####.##.#####.####.#
23   #o..##.......__.......##..o#
24   ###.##.##.########.##.##.###
25   ###.##.##.########.##.##.###
26   #......##....##....##......#
27   #.##########.##.##########.#
28   #.##########.##.##########.#
29   #..........................#
30   ############################
```

Los números de fila y columna son una guía: no forman parte del mapa. Las casillas se indican como (columna, fila), desde 0. Puntos más píldoras: 122 en las filas 1 a 19 y 122 en las filas 20 a 29; 244 en total.

Pac-Man y los fantasmas circulan por `.`, `o` y `_`. `-` y `H` solo se cruzan al salir de la casa o al volver a ella.

### Medidas

| Elemento              | Valor                                                 |
| --------------------- | ----------------------------------------------------- |
| Casilla               | 18 px                                                 |
| Origen del laberinto  | (148, 21); ocupa 504×558 px                           |
| Centro de una casilla | (18 × columna + 9, 18 × fila + 9), relativo al origen |
| Pac-Man               | Círculo de 11 px de radio                             |
| Fantasma              | 22×22 px                                              |
| Punto / píldora       | Cuadrado de 4 px / círculo de 6 px de radio           |
| Inicio de Pac-Man     | (252, 423), mirando a la izquierda                    |
| Inicio de Blinky      | (252, 207), fuera de la casa, hacia la izquierda      |
| Inicio de Pinky       | (252, 261), dentro de la casa                         |
| Inicio de Inky        | (216, 261), dentro de la casa                         |
| Inicio de Clyde       | (288, 261), dentro de la casa                         |
| Punto de salida       | (252, 207), sobre la puerta                           |

Todas las posiciones son del centro del personaje y relativas al origen del laberinto.

### Reglas y constantes

| Regla                          | Valor                                                     |
| ------------------------------ | --------------------------------------------------------- |
| Velocidad del 100 %            | 170,45 px/s (9,47 casillas por segundo, como el original) |
| Velocidad de los ojos          | 200 %                                                     |
| Velocidad dentro de la casa    | 40 %, también al salir, al entrar y al esperar            |
| Vidas                          | 3                                                         |
| Cartel ¡LISTO!                 | 2 s al empezar, en cada nivel y tras perder una vida      |
| Contacto con un fantasma       | Distancia entre centros menor que 12 px                   |
| Pausa al comer un fantasma     | 1 s; todo se detiene y se ven los puntos ganados          |
| Pérdida de una vida            | 1 s detenido y 1,5 s de animación                         |
| Nivel completado               | 1 s detenido y 2 s con el laberinto parpadeando 4 veces   |
| Espera al terminar             | 1,2 s con la escena atenuada, antes de `onGameOver`       |
| Salida de la casa              | Pinky a los 0 s, Inky a los 4 s, Clyde a los 8 s          |
| Parpadeo antes de fin de susto | 0,3 s por parpadeo: 0,15 s en blanco y 0,15 s en azul     |

El tiempo de salida cuenta desde que termina ¡LISTO!, y se reinicia en cada nivel y con cada vida.

**Velocidades**, en porcentaje de la máxima:

| Nivel    | Pac-Man | Pac-Man con susto | Fantasma          | Fantasma asustado |
| -------- | ------- | ----------------- | ----------------- | ----------------- |
| 1        | 80      | 90                | 75                | 50                |
| 2 a 4    | 90      | 95                | 85                | 55                |
| 5 a 20   | 100     | 100               | 95                | 60                |
| 21       | 90      | —                 | 95                | —                 |
| 22 y más | 90      | —                 | `95 + nivel − 21` | —                 |

Los niveles 1 a 21 son los del original. Desde el 22, el original no cambia más.

**Duración del susto:**

| Nivel    | Segundos | Parpadeos |
| -------- | -------- | --------- |
| 1        | 6        | 5         |
| 2        | 5        | 5         |
| 3        | 4        | 5         |
| 4        | 3        | 5         |
| 5        | 2        | 5         |
| 6        | 5        | 5         |
| 7 y 8    | 2        | 5         |
| 9        | 1        | 3         |
| 10       | 5        | 5         |
| 11       | 2        | 5         |
| 12 y 13  | 1        | 3         |
| 14       | 3        | 5         |
| 15 y 16  | 1        | 3         |
| 17       | 0        | 0         |
| 18       | 1        | 3         |
| 19 y más | 0        | 0         |

**Dispersión y persecución**, en segundos:

| Fase          | Nivel 1 | Niveles 2 a 4 | Nivel 5 y más |
| ------------- | ------- | ------------- | ------------- |
| Dispersión 1  | 7       | 7             | 5             |
| Persecución 1 | 20      | 20            | 20            |
| Dispersión 2  | 7       | 7             | 5             |
| Persecución 2 | 20      | 20            | 20            |
| Dispersión 3  | 5       | 5             | 5             |
| Persecución 3 | 20      | 1.033         | 1.037         |
| Dispersión 4  | 5       | 1/60          | 1/60          |
| Persecución 4 | Sin fin | Sin fin       | Sin fin       |

El reloj de fases se detiene durante el susto, ¡LISTO! y las pausas. Vuelve a la dispersión 1 en cada nivel y con cada vida.

### Movimiento de Pac-Man

- Avanza solo por el centro de los pasillos y se detiene, centrado, frente a un muro.
- La última dirección pulsada queda pedida hasta que se pueda aplicar. Soltar la tecla no la cancela; otra pulsación la reemplaza.
- Un cambio de sentido se aplica al instante. Un giro de 90°, al llegar al centro de una casilla cuya vecina en esa dirección sea transitable.
- Durante ¡LISTO! se puede pedir una dirección. Si no se pide ninguna, arranca hacia la izquierda.
- Come lo que haya en la casilla donde está su centro.

**Túnel.** En la fila 14, un personaje con `x < 0` pasa a `x + 504`, y con `x ≥ 504`, a `x − 504`. La columna vecina se calcula módulo 28. Cerca del borde se dibuja en los dos lados, recortado al laberinto.

### Fantasmas

Cada fantasma está en uno de estos estados: en la casa, saliendo, normal, asustado, ojos o entrando.

**Elección de dirección.** Al llegar al centro de una casilla, mira las vecinas transitables, sin contar la de atrás. Elige la que tenga menor distancia en línea recta, medida entre casillas, a su objetivo. En un empate, el orden es arriba, izquierda, abajo, derecha.

**Objetivos en persecución:**

| Fantasma | Color   | Casilla objetivo                                                                                                              |
| -------- | ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Blinky   | Rojo    | La de Pac-Man                                                                                                                 |
| Pinky    | Rosa    | 4 casillas delante de Pac-Man; si mira hacia arriba, 4 arriba y 4 a la izquierda                                              |
| Inky     | Cian    | `2 × A − B`: `A` está 2 casillas delante de Pac-Man (si mira hacia arriba, 2 arriba y 2 a la izquierda) y `B` es la de Blinky |
| Clyde    | Naranja | La de Pac-Man si está a 8 casillas o más; si no, su esquina                                                                   |

**Objetivos en dispersión.** Blinky (25, −3), Pinky (2, −3), Inky (27, 31) y Clyde (0, 31). Están fuera del laberinto, así que cada uno da vueltas en su esquina. Un objetivo fuera del mapa es válido: solo se usa para medir.

**Cambio de sentido.** Al cambiar de fase, y al comer una píldora, los fantasmas normales y asustados quedan marcados para invertir su sentido. Lo hacen en el centro de la próxima casilla. La marca es una sola: dos cambios seguidos producen una inversión. No se invierten al terminar el susto.

**Susto.** Al comer una píldora:

1. Todos los fantasmas, salvo los que son ojos o están entrando, se asustan durante el tiempo del nivel. También los que están en la casa.
2. El tiempo empieza de nuevo y el próximo fantasma comido vuelve a valer 200.
3. Un fantasma asustado elige al azar, con igual probabilidad, entre las direcciones posibles sin volver atrás.
4. El susto termina al agotarse el tiempo o cuando no queda ningún fantasma asustado.

En los niveles con 0 s, la píldora suma sus puntos e invierte a los fantasmas, pero no los asusta.

**Comido.** Un fantasma asustado que toca a Pac-Man pasa a ser solo ojos. Va hacia la casilla (13, 11) con la regla de elección de dirección, sin que nada lo afecte. Cuando cruza `x = 252` en la fila 11, baja hasta `y = 261` y va a su puesto: `x` = 252 para Blinky y Pinky, 216 para Inky y 288 para Clyde. Allí revive sin susto y sale de inmediato.

**Casa.** El que espera sube y baja 9 px alrededor de `y = 261`. Para salir va en horizontal hasta `x = 252`, sube hasta `y = 207` y sigue hacia la izquierda. Si está asustado sale igual, en azul.

### Orden de cada subpaso

1. Avanza Pac-Man y come lo que haya en su casilla.
2. Si comió el último de los 244, el nivel queda completado y no se evalúa nada más.
3. Avanzan los relojes y los fantasmas, en el orden Blinky, Pinky, Inky y Clyde.
4. Se evalúan los contactos. Si alguno es con un fantasma normal, Pac-Man pierde una vida. Si no, se come al primer asustado en el mismo orden; los demás se evalúan después de la pausa. Los ojos no cuentan.

**Perder una vida.** La vida se resta en el momento del contacto. Tras la animación, si quedan vidas, todos vuelven a su posición inicial, sin susto, y aparece ¡LISTO!. Lo ya comido no reaparece.

**Nivel nuevo.** Se reponen los 244 y las posiciones iniciales. Se conservan puntuación y vidas.

### Puntuación

| Evento                               | Puntos |
| ------------------------------------ | ------ |
| Punto                                | 10     |
| Píldora de poder                     | 50     |
| Primer fantasma con la misma píldora | 200    |
| Segundo                              | 400    |
| Tercero                              | 800    |
| Cuarto                               | 1.600  |

No hay bonificación por completar un nivel. Los puntos no dependen del nivel.

### Controles

| Tecla           | Acción            |
| --------------- | ----------------- |
| `↑` `↓` `←` `→` | Mover             |
| `W` `A` `S` `D` | Mover             |
| `P`             | Pausar y reanudar |

`P` es del reproductor; el motor no la escucha. La pantalla de inicio muestra las tres filas. WASD se detecta por posición física (`e.code`). El texto del catálogo es correcto: no cambia.

### Colores

Fijos en `games/pacman/constants.ts` porque el canvas no resuelve variables CSS:

| Elemento                        | Color     | Origen                         |
| ------------------------------- | --------- | ------------------------------ |
| Muros                           | `#3d5bff` | Escena de vista previa         |
| Muros al parpadear              | `#d8f6ff` | `--tx`                         |
| Puerta                          | `#ff9ad5` | Nuevo; la paleta no tiene rosa |
| Puntos y píldoras               | `#ffd9b0` | Escena de vista previa         |
| Pac-Man                         | `#ffe100` | Escena de vista previa         |
| Blinky                          | `#ff3b5c` | Escena de vista previa         |
| Pinky                           | `#ff9ad5` | Igual que la puerta            |
| Inky                            | `#00f5ff` | `--cy`                         |
| Clyde                           | `#ff9a4a` | `--bronze`                     |
| Fantasma asustado               | `#2b3dff` | Nuevo                          |
| Fantasma asustado, al parpadear | `#d8e4ee` | `--silver`                     |
| Cara del asustado               | `#ffd9b0` | Igual que los puntos           |
| Cara del asustado, al parpadear | `#ff3b5c` | Igual que Blinky               |
| Ojos                            | `#ffffff` | Escena de vista previa         |
| Pupilas                         | `#1a2bff` | Escena de vista previa         |
| ¡LISTO!                         | `#f5ff00` | `--ye`                         |
| Puntos ganados con un fantasma  | `#00f5ff` | `--cy`                         |
| Fondo                           | `#000000` | Igual que `.crt-screen`        |

### Dibujo

- **Muros.** Se unen los centros de las casillas `#` vecinas, en horizontal y vertical, con trazos de 10 px y extremos redondos; donde hay un bloque de 2×2 se rellena el cuadrado entre sus cuatro centros. Encima se repite lo mismo en negro con trazos de 6 px. Queda un contorno de 2 px.
- El laberinto vacío se dibuja una vez en un canvas auxiliar por color (normal y parpadeo) y se copia en cada cuadro.
- **Puerta.** Rectángulo de 36×4 px centrado en (252, 225).
- **Píldoras.** Parpadean: 0,2 s visibles y 0,2 s ocultas. En las pausas se ven fijas.
- **Pac-Man.** La boca se abre de 0° a 45° por lado y se cierra en 0,2 s mientras avanza; detenido, queda a 25°. En ¡LISTO! es un círculo completo. Al perder una vida, la boca se abre hacia arriba hasta que desaparece.
- **Fantasmas.** Cabeza redonda, tres ondas abajo que alternan cada 0,15 s y ojos orientados hacia su dirección. El asustado tiene dos ojos pequeños y una boca en zigzag.
- **Animación de pérdida.** Los fantasmas se ven durante el primer segundo y desaparecen al empezar la animación.
- **Textos.** `¡LISTO!`, en negrita de 18 px monospace, centrado en (252, 315), debajo de la casa. Los puntos ganados, en negrita de 14 px monospace, donde estaba el fantasma; Pac-Man y ese fantasma no se ven durante esa pausa.
- Brillo con un trazo ancho translúcido, sin `shadowBlur`.

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- `dt` se limita a 50 ms.
- Cada cuadro se divide en subpasos en los que ningún personaje avanza más de 4 px. Dos que se cruzan de frente se acercan 8 px como máximo por subpaso, así que siempre hay contacto.
- Un personaje que llega al centro de una casilla decide allí y usa el resto de su avance en la dirección nueva.
- Todo el estado vive dentro de `create`, incluidos los canvas auxiliares.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/`: `lazy-loading.md` y `preserving-ui-state.md`. Repasar `games/types.ts`, `games/asteroids/` y `games/snake/`.
2. Crear `games/pacman/constants.ts` y `games/pacman/maze.ts`: medidas, tiempos, puntos, colores, las funciones de velocidad, susto y fases por nivel, el mapa y las consultas de casillas. Los módulos no guardan estado.
3. Crear `games/pacman/ghosts.ts`: objetivos de cada fantasma, elección de dirección, y salida y entrada de la casa.
4. Crear `games/pacman/draw.ts`: laberinto, puntos, personajes y textos, según "Dibujo".
5. Crear `games/pacman/engine.ts`:
   - Estados: listo, jugando, pausa por fantasma comido, vida perdida, nivel completado y final.
   - Reglas: subpasos, túnel, comida, susto, fases, contactos, vidas y niveles según las tablas.
   - Teclado: `keydown` en `window`, solo durante la partida, con `preventDefault` en las teclas del juego. Ignorar `e.repeat` y las combinaciones con Ctrl, Alt o Meta.
   - Fin: con 0 vidas, después de la animación, atenuar la escena 1,2 s sin aceptar entrada y llamar a `onGameOver`.
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida.
   - `pause` detiene el bucle, quita los listeners y borra la dirección pedida. `resume` reinicia la marca de tiempo. Pac-Man sigue en la dirección que llevaba.
   - `destroy` hace lo mismo que `pause`, descarta la partida y es idempotente.
6. Crear `games/pacman/index.ts` con el `GameModule`. Todavía sin registrar.
7. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('pacman', 'Pac-Man', 1000000);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_pacman`. Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/`, en un archivo llamado con esa versión seguida de `_add_pacman.sql`. No cambia el esquema: no se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila, guardar puntuaciones falla.

8. Registrar `pacman` en `games/registry.ts`. Catálogo, detalle, `/jugar`, ranking y Salón de la Fama se activan solos por `isPlayable`.
9. Borrar `components/previews/PacmanScene.tsx`, su import y su entrada en `SCENES` (`components/previews/GamePreview.tsx`). En `app/globals.css`, borrar el comentario "Pac-Man", las reglas y los `@keyframes` de `pv-run`, `pv-jaw-top`, `pv-jaw-bottom` y `pv-dot`, y el comentario de `pv-dot`. Verificar antes con una búsqueda que ninguna otra escena los use.
10. En `CLAUDE.md`, pasar Pac-Man de la lista PRÓXIMAMENTE a la de jugables.
11. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado.

## Criterios de aceptación

**Partida**

- [ ] `/juegos/pacman/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en 0 puntos, 3 vidas y nivel 1.
- [ ] Las teclas del juego no desplazan la página.
- [ ] El canvas no muestra puntuación total, vidas, nivel ni GAME OVER.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida, también durante ¡LISTO! y el susto.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Una dirección pedida antes de pausar no se aplica al reanudar.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida con el HUD reiniciado y los 244 puntos y píldoras.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas del juego funcionan con normalidad en las demás páginas.

**Laberinto y Pac-Man**

- [ ] El laberinto coincide con el mapa de esta spec y se ve completo, con casillas cuadradas.
- [ ] Hay 240 puntos y 4 píldoras, y todos se pueden comer.
- [ ] Pac-Man empieza debajo de la casa y arranca hacia la izquierda después de 2 s de ¡LISTO!.
- [ ] Las flechas y WASD lo mueven en las cuatro direcciones.
- [ ] Una dirección pulsada antes de un cruce se aplica al llegar a él, aunque se haya soltado la tecla.
- [ ] El cambio de sentido es inmediato; una dirección bloqueada por un muro no lo detiene.
- [ ] Salir por un lado del túnel lo hace aparecer por el otro. Los fantasmas también lo cruzan.
- [ ] Pac-Man no puede entrar en la casa.
- [ ] Un punto suma 10 y una píldora, 50.
- [ ] Comer los 244 hace parpadear el laberinto y empieza el nivel siguiente, con las mismas vidas.

**Fantasmas**

- [ ] Blinky empieza fuera; Pinky sale enseguida, Inky a los 4 s y Clyde a los 8 s.
- [ ] En el nivel 1, los primeros 7 s cada fantasma que está fuera va hacia su esquina; después persiguen.
- [ ] Al cambiar de fase, los fantasmas invierten su sentido. Fuera de eso y de las píldoras, nunca vuelven atrás.
- [ ] La función de objetivo, con Pac-Man en (6, 5) mirando a la izquierda y Blinky en (10, 5), devuelve (6, 5) para Blinky, (2, 5) para Pinky y (−2, 5) para Inky.
- [ ] Con Pac-Man en (6, 5) mirando hacia arriba, el objetivo de Pinky es (2, 1).
- [ ] Clyde persigue a 8 casillas o más, y va a su esquina a menos de 8.
- [ ] Comer una píldora en el nivel 1 pone azules a los fantasmas durante 6 s, con 5 parpadeos al final.
- [ ] Comer cuatro con la misma píldora suma 200, 400, 800 y 1.600. Otra píldora vuelve a empezar en 200.
- [ ] Al comer uno, todo se detiene 1 s y se ven los puntos en su lugar.
- [ ] Los ojos vuelven a la casa por los pasillos y no dañan; el fantasma sale con su color aunque dure el susto.
- [ ] En el nivel 17 y desde el 19, la píldora no asusta: suma 50 e invierte a los fantasmas.
- [ ] Pac-Man y un fantasma no pueden cruzarse de frente sin contacto, ni con `dt` de 50 ms.

**Vidas y dificultad**

- [ ] Tocar un fantasma normal resta una vida y conserva los puntos comidos y la puntuación.
- [ ] Al perder la tercera vida, el HUD muestra 0 vidas, termina la animación, la escena se atenúa 1,2 s sin aceptar entrada y se abre el modal.
- [ ] La velocidad de los fantasmas es 75 % en el nivel 1, 85 en el 2, 95 en el 5 y el 21, 96 en el 22 y 104 en el 30.
- [ ] En el nivel 1, Pac-Man avanza a 136,4 px/s y los fantasmas a 127,8 px/s.
- [ ] La velocidad es la misma en monitores de 60 Hz y de 144 Hz.

**Ranking**

- [ ] `games` tiene la fila `pacman` con `max_score` 1000000.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `pacman`.
- [ ] Como invitado, la marca queda en `av:v1:scores:pacman` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/pacman` y en `/salon-de-la-fama?juego=pacman`.
- [ ] Una puntuación mayor que 1000000 es rechazada por la base.

**Plataforma**

- [ ] `/games` muestra Pac-Man con JUGAR y sin PRÓXIMAMENTE.
- [ ] Asteroids, Tetris, Arkanoid y Snake se siguen jugando y guardando igual que antes.
- [ ] Space Invaders conserva PRÓXIMAMENTE y su animación.
- [ ] No quedan referencias a `PacmanScene`, `pv-run`, `pv-jaw-top`, `pv-jaw-bottom` ni `pv-dot` en `app/` y `components/`.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** Pac-Man para el tema "laberintos". Es el clásico del género, ya está en el catálogo y tiene vista previa.
- **Sí:** velocidades, fases, susto y objetivos del arcade, tomados de The Pac-Man Dossier (https://pacman.holenet.info/).
- **Sí:** acelerar a los fantasmas desde el nivel 22. En el original la dificultad se estanca en el 21 y un experto podría jugar horas; así la partida siempre termina.
- **No:** pantalla rota del nivel 256. Es un error del original y ninguna partida llegaría.
- **Sí:** `max_score` de 1.000.000, válido para las dos etapas. Es el mismo valor de Asteroids y Arkanoid.
- **Sí:** los objetivos de Pinky e Inky se desvían a la izquierda cuando Pac-Man mira hacia arriba. Es un error del original que forma parte de su estrategia.
- **Sí:** contacto por distancia. El original compara casillas y a veces permite atravesar a un fantasma, lo que parece injusto.
- **Sí:** los fantasmas deciden al llegar a cada casilla. El original decide una casilla antes; la diferencia casi no se nota y el código es más simple.
- **Sí:** salida de la casa por tiempo en esta etapa. Es fácil de verificar; `pacman/02` la reemplaza por la del original.
- **Sí:** la dirección pedida se mantiene al soltar la tecla. El original usa una palanca que se deja inclinada; con teclado, esto evita giros perdidos.
- **Sí:** casillas de 18 px. Con 19 también cabe, pero 18 da centros enteros y deja margen.
- **Sí:** aspecto neón dibujado en canvas, sin sprites del original. Evita usar archivos sin licencia.
- **No:** sonido. El tema no lo pide y los efectos originales tienen derechos.
- **Supuesto:** el mapa reproduce el laberinto del arcade, pero se escribió de memoria, sin una fuente que lo confirme casilla por casilla. Conviene compararlo con una imagen del original antes de aprobar.
- **Supuesto:** las esquinas de dispersión son las casillas indicadas. La fuente las muestra en un diagrama, sin coordenadas; estas son las de uso común.
- **Supuesto:** ojos al 200 % y casa al 40 %. La fuente consultada no da esos valores.
- **Supuesto:** dirección al azar uniforme durante el susto. El original usa una secuencia pseudoaleatoria fija, que permitiría memorizar recorridos.
- **Supuesto:** duración de ¡LISTO!, de las pausas, de las animaciones y de los parpadeos. Se eligieron para que el ritmo sea ágil.
- **Supuesto:** el susto termina antes si ya no queda ningún fantasma asustado. Así el reloj de fases no queda detenido sin motivo.

## Riesgos

| Riesgo                                                                      | Mitigación                                                                                                         |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| "Pac-Man", sus personajes y su laberinto son propiedad de Bandai Namco      | El nombre ya se identificó en la SPEC 01. Confirmar los derechos antes de publicar; el mapa está en `maze.ts`.     |
| Un personaje queda desalineado o atraviesa un muro                          | El avance se corta en el centro de cada casilla y se decide allí. Hay criterios de laberinto y de túnel.           |
| `pacman/02` cambia puntos y dificultad: las marcas dejan de ser comparables | Implementar las dos etapas antes de publicar el juego. Si no, las marcas de esta etapa quedan en el mismo ranking. |
| Se registra el juego sin su fila en `games`                                 | La migración va antes del registro y el plan se detiene sin confirmación.                                          |
| La migración se aplica directo al proyecto remoto                           | Solo inserta una fila y requiere confirmación del usuario.                                                         |
| Un usuario envía una puntuación falsa pero plausible desde la consola       | Aceptado en la SPEC 06.                                                                                            |
| La escala de puntos difiere de la de otros juegos en `top_players`          | Aceptado; ponderar los juegos sería otra spec.                                                                     |

## Qué **no** entra en esta spec

- Frutas, vida extra y detalles finos de los fantasmas: van en `SPEC pacman/02`.
- Controles táctiles y gamepad.
- Sonido.
- Verificación de partidas en el servidor.
- Escenas entre niveles, otros laberintos y dos jugadores.
- Ponderación de puntos entre juegos.
- Tests automatizados.

Salvo lo de `pacman/02`, cada uno, si llega, va en su propia spec.
