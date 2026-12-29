# SPEC invaders/01 — Space Invaders: juego jugable con ranking

> **Estado:** Draft
> **Depende de:** SPEC 05, SPEC 06, SPEC 07, SPEC 11
> **Fecha:** 2026-12-29
> **Objetivo:** Hacer jugable Space Invaders en `/juegos/invaders/jugar`, con un motor propio en TypeScript fiel al arcade de 1978, controles táctiles y su ranking global.

## Por qué existe esta spec

Space Invaders está en el catálogo como PRÓXIMAMENTE, con una animación de vista previa. No hay código de referencia: esta spec define las reglas del arcade de Taito con valores concretos y las suma al contrato y al ranking existentes.

Es la primera de tres etapas. Aquí queda una partida completa; `SPEC invaders/02` agrega la nave misteriosa, la vida extra y los disparos con patrón del original, y `SPEC invaders/03`, el sonido.

## Alcance

**Dentro:**

- Motor de Space Invaders en `games/invaders/`, sin React ni dependencias nuevas.
- Formación de 5 filas × 11 columnas con tres tipos de invasor, cada uno con dos cuadros.
- Movimiento de un invasor por tick: la formación acelera a medida que quedan menos.
- Cañón con movimiento lateral y un solo disparo propio en pantalla.
- Hasta 3 disparos enemigos a la vez; uno apunta al cañón. Disparan más seguido según la puntuación.
- 4 escudos que se desgastan píxel a píxel.
- Choque entre un disparo propio y uno enemigo.
- 3 vidas; la partida termina al perder la última o cuando la formación llega al cañón.
- Oleadas que empiezan cada vez más abajo y, desde la 10, son cada vez más rápidas.
- Aspecto neón con la paleta de Arcade Vault, dibujado en canvas.
- Controles táctiles: botonera, declarada en `touch`.
- Fila de Space Invaders en la tabla `games`, que habilita su ranking.
- Registro en `games/registry.ts`: el juego deja de mostrarse como PRÓXIMAMENTE.
- Eliminación de la escena de Space Invaders de `components/previews/`, que queda sin uso.

**Fuera de alcance, cubierto por `SPEC invaders/02`:**

- Nave misteriosa y sus puntos.
- Vida extra.
- Tres tipos de disparo enemigo con las secuencias de columnas del original.
- Disparos enemigos más rápidos cuando quedan pocos invasores.

**Fuera de alcance, cubierto por `SPEC invaders/03`:**

- Sonido.

**Fuera de alcance, no previsto:**

- Skins: las propone el agente `skin-designer` al terminar.
- Dos jugadores, pantalla de demostración y tabla de puntos en pantalla.
- Gamepad.
- Verificación de partidas en el servidor.
- Tests automatizados.

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`       | `title`          | `max_score` |
| ---------- | ---------------- | ----------- |
| `invaders` | `Space Invaders` | 1000000     |

El valor sirve para las tres etapas. El juego no tiene un máximo exacto; esta es una estimación holgada de una partida excepcional de 40 oleadas:

| Concepto                                        | Cuenta                      | Puntos  |
| ----------------------------------------------- | --------------------------- | ------- |
| Una oleada                                      | 11 × 30 + 22 × 20 + 22 × 10 | 990     |
| 40 oleadas                                      | 40 × 990                    | 39.600  |
| Naves (`invaders/02`), 12 por oleada, todas 300 | 40 × 12 × 300               | 144.000 |
| **40 oleadas excepcionales**                    | 39.600 + 144.000            | 183.600 |
| **Tope**                                        | unas 5 veces la estimación  | 1000000 |

La nave aparece como mucho cada 25,6 s: 12 naves suponen más de 5 minutos por oleada, cuando sin destruir ninguno la invasión llega a los 154 s. En la oleada 40 los enemigos van 3,48 veces más rápido que al principio, así que no se espera que una partida legítima llegue al tope.

### Archivos

```
games/
  invaders/
    index.ts          exporta el GameModule
    engine.ts         bucle, estados, entrada, orden del tick y fin de partida
    formation.ts      movimiento y destrucción de los invasores
    shots.ts          disparo propio y disparos enemigos
    shields.ts        píxeles de los escudos y su desgaste
    sprites.ts        dibujos como texto
    draw.ts           dibujo de la escena
    constants.ts      medidas, tiempos, puntos, colores y funciones por oleada
```

### Contrato

Sin cambios en `games/types.ts`. `initialHud` es `{ score: 0, lives: 3, level: 1 }`.

En el HUD, NIVEL es la oleada en curso, sin tope. VIDAS incluye el cañón en juego.

El texto del catálogo en `lib/games.ts` es correcto: no cambia.

### Unidades y medidas

El original usa una pantalla de 224×256 píxeles. Aquí todo se mide en **píxeles originales (po)** y cada uno ocupa 3×3 px del canvas. Se muestran 200 filas; la puntuación y las vidas del original van en el HUD.

El **campo** mide 224×200 po, con `u` de 0 a 223 hacia la derecha y `v` de 0 a 199 hacia abajo. En el canvas, `x = 64 + 3u` e `y = 3v`: ocupa 672×600 px en el centro.

| Elemento            | Posición y tamaño en po                           |
| ------------------- | ------------------------------------------------- |
| Celda de un invasor | 16×8; columnas cada 16 y filas cada 16            |
| Formación, oleada 1 | Celdas en `u = 24 + 16c`, `v = 24 + 16f`          |
| Escudos             | 22×16, en `u` = 32, 77, 122 y 167; `v` = 152      |
| Cañón               | 13×8, en `v` = 176; `u` de 8 a 203, empieza en 16 |
| Línea de suelo      | `v` = 199, de 1 po de alto y 224 de ancho         |

`c` va de 0 a 10 y `f` de 0 (arriba) a 4 (abajo). La posición de un objeto es su esquina superior izquierda.

**Tick.** La simulación avanza en pasos fijos de 1/60 s. Todas las velocidades y duraciones se dan por tick.

### Formación

| Filas (`f`) | Tipo     | Ancho | Desplazamiento en su celda | Puntos |
| ----------- | -------- | ----- | -------------------------- | ------ |
| 0           | Calamar  | 8     | 4                          | 30     |
| 1 y 2       | Cangrejo | 11    | 2                          | 20     |
| 3 y 4       | Pulpo    | 12    | 2                          | 10     |

- El rectángulo de choque de un invasor es el de su dibujo: su ancho × 8.
- **Un invasor por tick.** En cada tick enemigo se mueve el siguiente invasor vivo y cambia de cuadro. El orden es la fila 4 de izquierda a derecha, después la 3, y así hasta la 0. Los destruidos se saltan sin gastar tick.
- Una **pasada** es un recorrido completo. Con 55 invasores dura 55 ticks; con 1, un tick.
- Todos avanzan 2 po en horizontal por pasada. La formación empieza hacia la derecha.
- Cuando queda 1 invasor, avanza 3 po hacia la derecha y 2 hacia la izquierda.
- **Bajada.** Al empezar una pasada, si va a la derecha y la celda de algún vivo cumple `u + 16 ≥ 216`, o va a la izquierda y cumple `u ≤ 8`, esa pasada baja 8 po a cada invasor y lo mueve en el sentido contrario.
- **Invasión.** Cuando el borde superior de un invasor vivo llega a `v = 176`, la partida termina, queden las vidas que queden.

Con los 55 vivos en la oleada 1, la primera bajada ocurre en la pasada 9 y las siguientes cada 16 pasadas. La invasión ocurre en la pasada 169, a unos 154 s.

**Destrucción.** El invasor desaparece, se ve su explosión durante 16 ticks y la formación no avanza en ese tiempo.

### Cañón y disparo propio

| Regla                 | Valor                                                   |
| --------------------- | ------------------------------------------------------- |
| Velocidad del cañón   | 1 po por tick (180 px/s del canvas)                     |
| Izquierda y derecha   | Con las dos pulsadas, no se mueve                       |
| Disparo               | 1×4 po; aparece en `u` del cañón + 6, `v` = 172         |
| Velocidad del disparo | 4 po por tick hacia arriba, desde el tick siguiente     |
| Disparos en pantalla  | 1                                                       |
| Pulsación             | Un disparo por pulsación; mantener no repite            |
| Pulsación sin permiso | Con un disparo o su explosión en curso, se descarta     |
| Borde superior        | Al llegar a `v = 0`, explota; el cráter va en `v` = 0   |
| Explosión del disparo | 16 ticks; contra un invasor, dura lo que la del invasor |

### Disparos enemigos

Hay 3 ranuras: A, B y C. Cada una tiene como mucho un disparo, de 3×7 po.

| Regla            | Valor                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Turno            | Una ranura por tick enemigo, en el orden A, B, C                                                                                      |
| Avance           | En su turno, 4 po hacia abajo (80 po/s con el factor 1)                                                                               |
| Aparición        | `u` = celda del tirador + 7, `v` = fila del tirador + 8                                                                               |
| Tirador          | El invasor vivo más bajo de la columna elegida                                                                                        |
| Sin disparo      | Si el borde inferior del tirador está por debajo de `v = 168`                                                                         |
| Columna de A     | Aquella cuyo invasor más bajo tiene el centro (`u` de su celda + 8) más cerca del centro del cañón (`u` + 6); en empate, la izquierda |
| Columna de B y C | Al azar, con igual probabilidad, entre las que tienen invasores                                                                       |
| Espera inicial   | 120 ticks de partida normal sin disparos nuevos, tras la aparición de cada oleada y tras perder una vida                              |
| Llegada abajo    | Cuando su borde inferior llega a `v = 199`, explota; el cráter va en `v` = 192                                                        |
| Explosión        | 12 ticks; la ranura queda ocupada                                                                                                     |

**Recarga.** Cada disparo cuenta sus **pasos**: los turnos que lleva avanzando. Una ranura libre dispara en su turno solo si los otros disparos en vuelo tienen al menos los pasos de recarga. Los que están explotando no se consideran.

| Puntuación    | Pasos de recarga |
| ------------- | ---------------- |
| Menos de 200  | 48               |
| 200 a 999     | 16               |
| 1.000 a 1.999 | 11               |
| 2.000 a 2.999 | 8                |
| 3.000 y más   | 7                |

### Escudos

- Cada escudo es una matriz de 22×16 píxeles, encendidos o apagados.
- Un disparo choca si su rectángulo contiene un píxel encendido. El **impacto** es la fila del primero que encuentra: desde abajo el disparo propio y desde arriba el enemigo.
- El impacto apaga los píxeles que coinciden con los `#` de su cráter. El disparo desaparece y se ve el cráter como explosión.
- Cráter propio, de 8×8: borde izquierdo en `u` del disparo − 3 y superior en la fila de impacto − 4.
- Cráter enemigo, de 6×8: borde izquierdo en `u` del disparo − 2 y superior en la fila de impacto − 2.
- Un invasor apaga los píxeles que quedan bajo su rectángulo.
- Los 4 escudos se restauran en cada oleada. No se restauran al perder una vida.

### Choques entre disparos

Si los rectángulos del disparo propio y de uno enemigo se superponen, explotan los dos, cada uno con su cráter desde el borde superior del disparo.

### Vidas

- **Golpe.** Si el rectángulo de un disparo enemigo toca un píxel encendido del cañón, se resta una vida en el momento.
- **Pérdida.** 60 ticks de explosión, con dos cuadros que alternan cada 6, y 60 ticks sin cañón. Todo lo demás está detenido.
- **Reaparición.** Si quedan vidas: se borran todos los disparos, el cañón vuelve a `u = 16` y empieza la espera de 120 ticks. La formación y los escudos siguen como estaban.
- **Fin por golpe.** Sin vidas: tras los 60 ticks de explosión, la escena se atenúa 72 ticks (1,2 s) y se llama a `onGameOver`.
- **Fin por invasión.** Las vidas pasan a 0, el cañón explota 60 ticks, la escena se atenúa 72 ticks y se llama a `onGameOver`.

### Oleadas

- **Aparición.** Al empezar cada oleada, los invasores se dibujan de a uno por tick, en el orden de movimiento (55 ticks). El cañón se puede mover, pero no disparar, y nada más avanza.
- **Completada.** Al destruir el invasor 55, todo se detiene 120 ticks, con su explosión visible los primeros 16. Después sube el nivel, se borran los disparos, se restauran escudos y formación y el cañón vuelve a `u = 16`. Se conservan puntuación y vidas.
- **Altura.** A cada `v` inicial de la formación se le suma el descenso de la oleada:

| Oleada        | 1   | 2   | 3   | 4 a 6 | 7 y más |
| ------------- | --- | --- | --- | ----- | ------- |
| Descenso (po) | 0   | 24  | 40  | 48    | 56      |

- **Factor enemigo.** `f = 1` hasta la oleada 9 y `f = 1 + 0,08 × (oleada − 9)` desde la 10, sin tope.

| Oleada | 9   | 10   | 20   | 30   | 40   |
| ------ | --- | ---- | ---- | ---- | ---- |
| `f`    | 1   | 1,08 | 1,88 | 2,68 | 3,48 |

**Tick enemigo.** En cada tick, un acumulador suma `f`; por cada unidad entera se ejecuta un tick enemigo. La formación y los disparos enemigos avanzan en ticks enemigos. Las demás duraciones, el cañón y el disparo propio usan ticks normales.

### Orden de cada tick

Durante la partida normal:

1. Se mueve el cañón.
2. Si hay un disparo pedido y permitido, aparece. La pulsación se consume.
3. Avanza el disparo propio, salvo que acabe de aparecer, y se evalúa contra invasores, disparos enemigos, escudos y borde superior, en ese orden.
4. Si no quedan invasores, la oleada está completada y no se evalúa nada más.
5. Por cada tick enemigo: se mueve un invasor (salvo durante una explosión), se apagan los escudos que toque y se revisa la invasión; si la hay, no se evalúa nada más. Después avanza o dispara la ranura de turno y se evalúa contra el disparo propio, los escudos y el suelo.
6. Se evalúa el contacto de todos los disparos enemigos con el cañón.

### Puntuación

| Evento           | Puntos |
| ---------------- | ------ |
| Calamar (fila 0) | 30     |
| Cangrejo (1 y 2) | 20     |
| Pulpo (3 y 4)    | 10     |

No hay puntos por completar una oleada ni por vidas restantes.

### Controles

| Tecla     | Acción            |
| --------- | ----------------- |
| `←` `→`   | Mover             |
| `A` `D`   | Mover             |
| `ESPACIO` | Disparar          |
| `P`       | Pausar y reanudar |

`P` es del reproductor; el motor no la escucha. La pantalla de inicio muestra las cuatro filas. `A` y `D` se detectan por posición física (`e.code`). El cañón se mueve hacia un lado mientras quede pulsada alguna tecla o botón de ese lado.

### Controles táctiles

`type: "buttons"`:

| `slot`    | `action` | `text` | `label`              | Al mantener              |
| --------- | -------- | ------ | -------------------- | ------------------------ |
| `left`    | `left`   | ←      | Mover a la izquierda | Sigue moviendo           |
| `right`   | `right`  | →      | Mover a la derecha   | Sigue moviendo           |
| `primary` | `fire`   | FUEGO  | Disparar             | Un disparo por pulsación |

`hints` de la pantalla de inicio:

| Teclas  | Acción   |
| ------- | -------- |
| `← →`   | Mover    |
| `FUEGO` | Disparar |

### Colores

Fijos en `games/invaders/constants.ts` porque el canvas no resuelve variables CSS:

| Elemento                 | Color     | Origen                  |
| ------------------------ | --------- | ----------------------- |
| Calamar                  | `#ff006e` | `--mg`                  |
| Cangrejo                 | `#00f5ff` | `--cy`                  |
| Pulpo                    | `#7dff4a` | Color del catálogo      |
| Cañón y su explosión     | `#7dff4a` | Color del catálogo      |
| Escudos y línea de suelo | `#00ff88` | `--gr`                  |
| Disparo propio           | `#d8f6ff` | `--tx`                  |
| Disparos enemigos        | `#f5ff00` | `--ye`                  |
| Fondo                    | `#000000` | Igual que `.crt-screen` |

La explosión de un invasor usa el color de su tipo, y cada cráter, el del disparo que lo causa.

### Dibujos

`#` es un píxel encendido y `.` uno transparente. Cada carácter es 1 po.

Invasores, 8 filas cada uno:

```
Calamar 1   Calamar 2   Cangrejo 1    Cangrejo 2    Pulpo 1        Pulpo 2
...##...    ...##...    ..#.....#..   ..#.....#..   ....####....   ....####....
..####..    ..####..    ...#...#...   #..#...#..#   .##########.   .##########.
.######.    .######.    ..#######..   #.#######.#   ############   ############
##.##.##    ##.##.##    .##.###.##.   ###.###.###   ###..##..###   ###..##..###
########    ########    ###########   ###########   ############   ############
..#..#..    .#.##.#.    #.#######.#   .#########.   ...##..##...   ..###..###..
.#.##.#.    #......#    #.#.....#.#   ..#.....#..   ..##.##.##..   .##..##..##.
#.#..#.#    .#....#.    ...##.##...   .#.......#.   ##........##   ..##....##..
```

Cañón (13×8) y explosión de un invasor (13×8, centrada en su celda desde `u + 2`):

```
Cañón           Explosión de invasor
......#......   ....#...#....
.....###.....   .#...#.#...#.
.....###.....   ..#.......#..
.###########.   ...#.....#...
#############   ##.........##
#############   ...#.....#...
#############   ..#..#.#..#..
#############   .#..#...#..#.
```

Explosión del cañón (15×8, con su borde izquierdo en `u` del cañón − 1):

```
Cuadro 1          Cuadro 2
......#........   ..#.........#..
...........#...   .....#..#......
......#.#......   #......##.....#
.#..#..........   ...#.#....#....
....#.##...#...   .......##...#..
..#.######.....   ..#.########...
.##########.#..   ...##########..
##############.   .#############.
```

Escudo (22×16):

```
....##############....
...################...
..##################..
.####################.
######################
######################
######################
######################
######################
######################
######################
######################
#######........#######
######..........######
#####............#####
#####............#####
```

Disparo enemigo (3×7, alterna en cada paso) y cráteres:

```
Disparo 1   Disparo 2   Cráter propio   Cráter enemigo
.#.         .#.         #...#..#        ..#...
#..         ..#         ..#...#.        #...#.
.#.         .#.         .######.        ..##.#
..#         #..         ########        .####.
.#.         .#.         ########        #.###.
#..         ..#         .######.        .#####
.#.         .#.         ..#..#..        #.###.
                        #..#...#        .#.#.#
```

El disparo propio es una línea de 1×4 po.

### Dibujo

- Los dibujos se preparan una vez en canvas auxiliares, con 3×3 px por po.
- Brillo sin `shadowBlur`: una copia del dibujo con cuadrados de 5×5 px, centrados en cada píxel y compuesta con opacidad 0,25, debajo del dibujo sólido.
- Los escudos se dibujan píxel a píxel, sin brillo.
- Al terminar, la escena se dibuja con opacidad 0,35.
- El canvas no muestra textos.

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- `dt` se limita a 50 ms. Un acumulador convierte el tiempo en ticks de 1/60 s y conserva el resto.
- Todo el estado vive dentro de `create`, incluidos los canvas auxiliares.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/`: `lazy-loading.md` y `preserving-ui-state.md`. Repasar `games/types.ts`, `games/asteroids/` y `games/snake/`.
2. Crear `games/invaders/constants.ts` y `games/invaders/sprites.ts`: medidas, tiempos, puntos, colores, las funciones de descenso, factor enemigo y recarga, y los dibujos. Los módulos no guardan estado.
3. Crear `games/invaders/formation.ts`, `games/invaders/shots.ts` y `games/invaders/shields.ts` según las reglas.
4. Crear `games/invaders/draw.ts` según "Dibujo".
5. Crear `games/invaders/engine.ts`:
   - Estados: aparición, jugando, cañón destruido, oleada completada y final.
   - Reglas: ticks, ticks enemigos y el orden indicado.
   - Teclado: `keydown` y `keyup` en `window`, solo durante la partida, con `preventDefault` en las teclas del juego y en `↑` `↓`. Ignorar `e.repeat`, las combinaciones con Ctrl, Alt o Meta, y ESPACIO con el foco en un botón o enlace.
   - `press` y `release` comparten la lógica del teclado. `press` se ignora sin una partida en curso y con acciones desconocidas; `fire` solo actúa en el estado jugando. Un lado mantenido sigue activo al reaparecer el cañón.
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida, tras la espera final.
   - `pause` detiene el bucle, quita los listeners y vacía teclas y disparo pedido. `resume` reinicia la marca de tiempo.
   - `destroy` hace lo mismo que `pause`, descarta la partida y es idempotente.
6. Crear `games/invaders/index.ts` con el `GameModule`, incluido `touch`. Todavía sin registrar.
7. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('invaders', 'Space Invaders', 1000000);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_invaders`. Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/`, en un archivo llamado con esa versión seguida de `_add_invaders.sql`. No cambia el esquema: no se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila, guardar puntuaciones falla.

8. Registrar `invaders` en `games/registry.ts`:

   ```ts
   invaders: () => import("@/games/invaders").then((m) => m.invaders),
   ```

9. Borrar `components/previews/InvadersScene.tsx`, su import y su entrada en `SCENES` (`components/previews/GamePreview.tsx`). En `app/globals.css`, borrar el comentario "Space Invaders" y las reglas y los `@keyframes` de `pv-march`, `pv-legs`, `pv-ship`, `pv-shot-1`, `pv-shot-2`, `pv-hit-1`, `pv-hit-2`, `pv-blast-1` y `pv-blast-2`. Verificar antes con una búsqueda que ninguna otra escena los use. Si `SCENES` queda vacío, `GamePreview` se conserva y devuelve `null`.
10. En `CLAUDE.md`, pasar Space Invaders de la lista PRÓXIMAMENTE a la de jugables.
11. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil en vertical y en horizontal.

## Criterios de aceptación

Los estados difíciles de alcanzar se comprueban con un estado preparado temporalmente, que no queda en el código.

**Partida**

- [ ] `/juegos/invaders/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en 0 puntos, 3 vidas y nivel 1.
- [ ] Las teclas del juego no desplazan la página.
- [ ] El canvas no muestra puntuación, vidas, nivel ni GAME OVER.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida, también durante la aparición y las explosiones.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Una tecla mantenida al pausar no sigue activa al reanudar.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida con el HUD reiniciado, 55 invasores y los escudos enteros.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas del juego funcionan con normalidad en las demás páginas.

**Formación**

- [ ] Hay 11 calamares, 22 cangrejos y 22 pulpos, con los dibujos de esta spec.
- [ ] Los colores coinciden con la tabla, con brillo en todos los dibujos menos en los escudos.
- [ ] Se forman de a uno al empezar cada oleada.
- [ ] Con 55 vivos avanza 2 po cada 55 ticks, de forma escalonada y cambiando de cuadro.
- [ ] Con 1 vivo avanza 3 po por tick a la derecha y 2 a la izquierda.
- [ ] En la oleada 1, sin destruir ninguno, baja 8 po en la pasada 9 y después cada 16 pasadas.
- [ ] Al destruir las columnas de un lado, la formación llega más lejos hacia ese lado antes de bajar.
- [ ] Al destruir uno, se ve su explosión y la formación se detiene 16 ticks.
- [ ] Un invasor que llega a la fila del cañón termina la partida, aunque queden vidas, y el HUD muestra 0.

**Cañón y disparos**

- [ ] El cañón va a 60 po/s entre `u` = 8 y `u` = 203; con las dos direcciones pulsadas no se mueve.
- [ ] Nunca hay dos disparos propios, y mantener ESPACIO no dispara de nuevo.
- [ ] Destruir un calamar suma 30, un cangrejo 20 y un pulpo 10. Una oleada completa suma 990.
- [ ] No hay disparos enemigos durante los primeros 120 ticks de cada oleada y de cada vida.
- [ ] Nunca hay más de 3 disparos enemigos, y la ranura A dispara desde la columna más cercana al cañón.
- [ ] La función de recarga devuelve 48 con 0 y 190 puntos, 16 con 200, 11 con 1.000, 8 con 2.000 y 7 con 3.000.
- [ ] Un disparo propio y uno enemigo que se cruzan explotan los dos.
- [ ] Ningún invasor con su borde inferior por debajo de `v = 168` dispara.

**Escudos**

- [ ] Hay 4 escudos iguales al dibujo, en las posiciones indicadas.
- [ ] Los disparos propios los desgastan desde abajo y los enemigos desde arriba, con la forma de sus cráteres.
- [ ] Un disparo pasa por un hueco abierto en un escudo.
- [ ] Los invasores borran la parte del escudo que atraviesan.
- [ ] Siguen dañados al perder una vida y se restauran en la oleada siguiente.

**Vidas y oleadas**

- [ ] Un golpe resta una vida, detiene todo 120 ticks y devuelve el cañón a la izquierda sin disparos en pantalla.
- [ ] Al perder la tercera, la escena se atenúa 1,2 s sin aceptar entrada y se abre el modal.
- [ ] Destruir los 55 sube el nivel, repone formación y escudos y conserva puntos y vidas.
- [ ] La función de descenso devuelve 0, 24, 40, 48, 48, 48 y 56 para las oleadas 1 a 7, y 56 para la 10 y la 30.
- [ ] La función de factor devuelve 1 en la oleada 9, 1,08 en la 10 y 1,88 en la 20.
- [ ] En la oleada 10, la formación y los disparos enemigos van un 8 % más rápido, y el cañón y su disparo, igual que antes.
- [ ] La velocidad es la misma en monitores de 60 Hz y de 144 Hz.

**Controles táctiles**

- [ ] En un dispositivo táctil, la pantalla de inicio muestra las instrucciones táctiles y no aparece "ESTE JUEGO REQUIERE TECLADO".
- [ ] Se puede mover y disparar a la vez con dos dedos, en vertical y en horizontal.
- [ ] Mantener FUEGO dispara una sola vez.
- [ ] Un control pulsado al pausar no sigue activo al reanudar.
- [ ] Girar el dispositivo durante la partida la pausa sin perder el progreso.

**Ranking**

- [ ] `games` tiene la fila `invaders` con `max_score` 1000000.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `invaders`.
- [ ] Como invitado, la marca queda en `av:v1:scores:invaders` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/invaders` y en `/salon-de-la-fama?juego=invaders`.
- [ ] Una puntuación mayor que 1000000 es rechazada por la base.

**Plataforma**

- [ ] `/games` muestra Space Invaders con JUGAR y sin PRÓXIMAMENTE.
- [ ] Asteroids, Tetris, Arkanoid, Snake y Turno Nocturno se siguen jugando y guardando igual que antes.
- [ ] Si Pac-Man sigue sin motor, conserva PRÓXIMAMENTE y su animación.
- [ ] No quedan referencias a `InvadersScene` ni a las clases `pv-` de Space Invaders en `app/` y `components/`.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

La verificación en la web usó solo resúmenes de búsqueda: no se pudieron abrir las páginas. Fuentes: https://computerarcheology.com/Arcade/SpaceInvaders/Code.html, https://shmups.wiki/library/Space_Invaders, https://ronjeffries.com/articles/020-invaders-50ff/i-66/ y https://github.com/mamedev/mame/blob/master/src/mame/midw8080/8080bw.cpp.

- **Sí:** Space Invaders, pedido por el usuario. Comparte el disparo con Asteroids y la categoría con otros juegos, pero la formación y los escudos dan otra partida.
- **Sí:** según las fuentes, formación de 11×5, puntos 30, 20 y 10, 4 escudos, un solo disparo propio, 3 vidas, fin por invasión, un invasor movido por cuadro y las alturas iniciales de las oleadas 1 a 9.
- **Sí:** escala entera de 3 px por po y campo de 200 filas. Los píxeles quedan nítidos y el juego ocupa todo el alto.
- **Sí:** desde la oleada 10 la formación no vuelve a empezar arriba y los enemigos aceleran un 8 % por oleada. El original repite las alturas y un experto puede jugar sin fin.
- **Sí:** ticks fijos de 1/60 s. El ritmo del original depende de sus cuadros.
- **Sí:** botonera y no arrastre. El arrastre cambiaría la velocidad del cañón, que es parte de la dificultad.
- **Sí:** `max_score` de 1.000.000, válido para las tres etapas. Es el mismo de Asteroids y Arkanoid.
- **Sí:** color por tipo de invasor. El original es monocromo, con franjas de color superpuestas.
- **No:** sprites ni archivos del original. Todo se dibuja en canvas, sin problemas de licencia de archivos.
- **No:** cambiar la ficha del catálogo. Su texto no promete controles ni reglas falsas.
- **Supuesto:** el reparto de filas por tipo: una de calamares, dos de cangrejos y dos de pulpos.
- **Supuesto:** los dibujos de invasores, cañón, escudo, explosiones, cráteres y disparos se escribieron de memoria. Conviene compararlos con imágenes del original.
- **Supuesto:** posiciones de formación, escudos y cañón, márgenes de 8 po, avances de 2 y 8 po, velocidad del cañón (1 po por tick), del disparo propio (4) y del enemigo (4 cada 3 ticks). Son valores recordados, sin fuente consultada.
- **Supuesto:** pasos de recarga y sus umbrales. Valores recordados del original, que la búsqueda no confirmó.
- **Supuesto:** en esta etapa B y C eligen la columna al azar. `invaders/02` las reemplaza por las secuencias del original.
- **Supuesto:** A apunta a la columna más cercana con invasores, para no desperdiciar turnos.
- **Supuesto:** el límite de `v = 168` para disparar. Evita disparos que aparecen sobre el cañón.
- **Supuesto:** un disparo por pulsación y las pulsaciones sin permiso se descartan.
- **Supuesto:** al chocar dos disparos explotan ambos. En el original a veces sobrevive el enemigo.
- **Supuesto:** duraciones de explosiones, esperas, aparición y atenuación, y posición inicial del cañón.

## Riesgos

| Riesgo                                                                        | Mitigación                                                                                                 |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| "Space Invaders" y sus invasores son marcas y diseños de Taito                | El nombre ya se identificó en la SPEC 01. Confirmar los derechos antes de publicar; están en `sprites.ts`. |
| La dificultad no se probó y varios valores son de memoria                     | Están en `constants.ts`. Ajustar antes de guardar marcas reales.                                           |
| La curva desde la oleada 10 es propia y puede ser muy dura o muy suave        | Una sola constante (0,08) la controla.                                                                     |
| `invaders/02` agrega puntos y vida extra: las marcas dejan de ser comparables | Implementar las etapas 01 y 02 antes de publicar el juego.                                                 |
| Los invasores se ven pequeños a 320 px de ancho                               | El campo usa todo el alto y el 84 % del ancho del canvas. Probar en un teléfono real.                      |
| Se registra el juego sin su fila en `games`                                   | La migración va antes del registro y el plan se detiene sin confirmación.                                  |
| La migración se aplica directo al proyecto remoto                             | Solo inserta una fila y requiere confirmación del usuario.                                                 |
| Un usuario envía una puntuación falsa pero plausible desde la consola         | Aceptado en la SPEC 06.                                                                                    |
| Space Invaders da pocos puntos y pesa menos en `top_players`                  | Aceptado; ponderar los juegos sería otra spec.                                                             |

## Qué **no** entra en esta spec

- Nave misteriosa, vida extra y disparos con patrón: van en `SPEC invaders/02`.
- Sonido: va en `SPEC invaders/03`.
- Skins, dos jugadores y pantalla de demostración.
- Gamepad.
- Verificación de partidas en el servidor.
- Ponderación de puntos entre juegos.
- Tests automatizados.

Salvo lo de `invaders/02` e `invaders/03`, cada uno, si llega, va en su propia spec.
