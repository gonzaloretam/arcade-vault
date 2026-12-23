# SPEC 08 — Arkanoid: juego jugable con ranking

> **Estado:** Implemented
> **Depende de:** SPEC 05, SPEC 06, SPEC 07
> **Fecha:** 2026-12-23
> **Objetivo:** Hacer jugable Arkanoid en `/juegos/arkanoid/jugar`, portando `references/templates/started-games/04-arkanoid` a TypeScript, con su ranking global.

## Por qué existe esta spec

Arkanoid está en el catálogo como PRÓXIMAMENTE. Ya existe en JavaScript puro, pero usa variables globales, trae su propio marcador y pausa, y permite saltar de nivel. Además tiene un puntaje máximo de 2.080, así que todos los que lo completen empatarían. Esta spec lo adapta al contrato vigente, corrige sus rebotes y le quita el final para que el ranking distinga a los jugadores. Es el primer juego con ratón y con sonido.

## Alcance

**Dentro:**

- Motor de Arkanoid en `games/arkanoid/`, sin React ni dependencias nuevas.
- Paleta con ratón o con `←` `→`.
- Saque con ESPACIO o clic: la pelota espera pegada a la paleta.
- Rebote en la paleta según el punto de impacto.
- Rebote en los bloques según el lado golpeado.
- Los 5 niveles de la referencia, repetidos sin fin y cada vez más rápidos.
- 3 vidas; la partida termina al perder la última.
- 10 puntos por bloque, multiplicados por el nivel.
- Animación breve al romper un bloque.
- Sonidos de rebote y de rotura de la referencia.
- Aspecto neón con la paleta de Arcade Vault.
- Fila de Arkanoid en la tabla `games`, que habilita su ranking.
- Registro en `games/registry.ts`: el juego deja de mostrarse como PRÓXIMAMENTE.
- Eliminación de la escena de Arkanoid de `components/previews/`, que queda sin uso.

**Fuera de alcance (para futuras specs):**

- Controles táctiles y gamepad.
- Botón de silencio, control de volumen y música.
- Sonido en los demás juegos.
- Verificación de partidas en el servidor.
- Tests automatizados.
- Power-ups, bloques resistentes o indestructibles y vidas extra.
- Pantalla de transición entre niveles.

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`       | `title`    | `max_score` |
| ---------- | ---------- | ----------- |
| `arkanoid` | `Arkanoid` | 1000000     |

El juego no tiene un máximo exacto. Los 5 primeros niveles suman 5.810 puntos:

| Nivel | Bloques | Puntos por bloque | Total |
| ----- | ------- | ----------------- | ----- |
| 1     | 60      | 10                | 600   |
| 2     | 40      | 20                | 800   |
| 3     | 30      | 30                | 900   |
| 4     | 39      | 40                | 1.560 |
| 5     | 39      | 50                | 1.950 |

Completar 65 niveles suma 886.730 puntos y completar 70, 1.027.740. En el nivel 65 la pelota iría a unos 9.800 px/s, así que ninguna partida legítima llega al tope.

### Archivos

```
games/
  arkanoid/
    index.ts          exporta el GameModule
    engine.ts         bucle, estado, entrada, reglas y dibujo
    levels.ts         los 5 patrones
    sounds.ts         reproducción de los dos sonidos
    constants.ts      medidas, velocidades, puntos y colores
public/
  assets/
    arkanoid/
      ball-bounce.mp3
      break-sound.mp3
```

### Contrato

Sin cambios en `games/types.ts`. `initialHud` es `{ score: 0, lives: 3, level: 1 }`.

En el HUD, NIVEL es el número de nivel, que sigue contando después del 5. VIDAS incluye la que está en juego.

### Reglas y constantes

| Regla                      | Valor                                                     | Referencia                 |
| -------------------------- | --------------------------------------------------------- | -------------------------- |
| Paleta                     | 81×14 px, y = 560; empieza centrada                       | Igual                      |
| Paleta con teclado         | 400 px/s × multiplicador del nivel                        | 400 px/s fijos             |
| Pelota                     | 16×16 px para los choques; se dibuja como un círculo      | Igual                      |
| Velocidad base             | 360,56 px/s, el módulo de (200, −300)                     | Igual                      |
| Multiplicador, niveles 1–5 | 1, 1,1, 1,21, 1,33 y 1,46                                 | Igual                      |
| Multiplicador, nivel n > 5 | `1,46 × 1,05^(n − 5)`, sin tope                           | No existe                  |
| Saque                      | Con ESPACIO o clic; sale en dirección (200, −300)         | Inmediato, misma dirección |
| Rebote en la paleta        | De 0° en el centro a 60° en los bordes, desde la vertical | Invierte `vy`; ángulo fijo |
| Rebote en las paredes      | Izquierda, derecha y techo                                | Igual                      |
| Bloque                     | 64×24 px; cuadrícula de 10×6 con origen en (80, 80)       | Igual                      |
| Rebote en los bloques      | Horizontal o vertical, según el lado golpeado             | Siempre vertical           |
| Resistencia                | Un golpe                                                  | Igual                      |
| Vidas                      | 3, sin vidas extra                                        | Igual                      |
| Pelota perdida             | Cuando `y > 600`: resta una vida y vuelve a la paleta     | Igual                      |
| Nivel completado           | Carga el siguiente; la pelota vuelve a la paleta          | Igual, hasta el 5          |
| Animación de rotura        | 150 ms                                                    | Igual, con sprites         |
| Espera al terminar         | 1,2 s con la escena atenuada, antes de `onGameOver`       | Inmediato                  |

**Rebote en la paleta.** Con `d` igual a la distancia horizontal del centro de la pelota al centro de la paleta, dividida por media paleta y limitada a [−1, 1], el ángulo es `d × 60°`. Entonces `vx = v × sen(ángulo)` y `vy = −v × cos(ángulo)`. La velocidad total `v` no cambia. Como en la referencia, solo rebota si la pelota baja y su borde inferior está entre `y` y `y + alto + 8` de la paleta.

**Rebote en los bloques.** Se rompe un solo bloque por subpaso: el de mayor superficie de contacto. Se compara cuánto entró la pelota en cada eje:

- Si entró menos en horizontal, el golpe es lateral y cambia `vx`.
- Si entró menos en vertical, o igual, cambia `vy`.

La pelota se saca del bloque por ese eje y se aleja de él. Así, la unión entre dos bloques contiguos se comporta como una superficie lisa.

**Niveles.** El nivel `n` usa el patrón `((n − 1) mod 5) + 1`. `#` es un bloque y `.` un hueco:

```
1 ##########   2 ....##....   3 #.#.#.#.#.   4 ##.##.##.#   5 ##########
  ##########     ...####...     .#.#.#.#.#     .###.##.#.     #...#....#
  ##########     ..######..     #.#.#.#.#.     #.#.##.###     ##########
  ##########     .########.     .#.#.#.#.#     ##.##.##..     #...#....#
  ##########     ##########     #.#.#.#.#.     .###.##.##     #...#....#
  ##########     ##########     .#.#.#.#.#     #.#.##.##.     ##########
```

Colores de cada patrón, por fila de arriba a abajo:

| Patrón | Colores                                                         |
| ------ | --------------------------------------------------------------- |
| 1      | rojo, amarillo, cian, violeta, naranja, verde                   |
| 2      | gris, cian, naranja, amarillo, violeta, verde                   |
| 3      | amarillo en las filas 1 a 3; violeta en las filas 4 a 6         |
| 4      | cian, violeta, verde, amarillo, naranja, rojo                   |
| 5      | cian en el marco exterior; naranja en los 11 bloques interiores |

### Puntuación

| Evento      | Puntos     |
| ----------- | ---------- |
| Bloque roto | 10 × nivel |

No hay bonificación por completar un nivel ni por vidas restantes.

### Controles

| Entrada          | Acción            |
| ---------------- | ----------------- |
| `←` `→` `RATÓN`  | Mover la paleta   |
| `ESPACIO` `CLIC` | Lanzar la pelota  |
| `P`              | Pausar y reanudar |

`P` es del reproductor; el motor no la escucha. `Escape` no hace nada. La pantalla de inicio muestra las tres filas. El texto del catálogo ya menciona flechas y ratón: no cambia.

### Colores

Fijos en `games/arkanoid/constants.ts` porque el canvas no resuelve variables CSS:

| Elemento            | Color     | Origen                  |
| ------------------- | --------- | ----------------------- |
| Bloque rojo         | `#ff006e` | `--mg`                  |
| Bloque amarillo     | `#f5ff00` | `--ye`                  |
| Bloque cian         | `#00f5ff` | `--cy`                  |
| Bloque violeta      | `#b48aff` | Violeta del catálogo    |
| Bloque naranja      | `#ff9a4a` | `--bronze`              |
| Bloque verde        | `#00ff88` | `--gr`                  |
| Bloque gris         | `#d8e4ee` | `--silver`              |
| Paleta y pelota     | `#d8f6ff` | `--tx`                  |
| Puntas de la paleta | `#ff006e` | `--mg`                  |
| Bordes del campo    | `#24505a` | `--edge`                |
| Fondo               | `#000000` | Igual que `.crt-screen` |

### Sonidos

| Archivo           | Cuándo suena                       |
| ----------------- | ---------------------------------- |
| `ball-bounce.mp3` | Rebote en una pared o en la paleta |
| `break-sound.mp3` | Rotura de un bloque                |

El rebote se reproduce al volumen por defecto, como en la referencia; la rotura, al 35 %, porque a volumen completo resulta muy fuerte. Cada sonido usa 4 elementos `Audio` por turnos, para que varios puedan superponerse sin pedir el archivo de nuevo.

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- `dt` se limita a 50 ms.
- El avance de la pelota se divide en subpasos de 8 px como máximo, con choques en cada uno. Sin esto, a velocidad alta atravesaría la paleta y los bloques.
- Cada bloque se dibuja con un margen interior de 2 px por lado; el choque usa el tamaño completo.
- Todo el estado vive dentro de `create`, incluidos los `Audio`.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/`: `lazy-loading.md` y `preserving-ui-state.md`. Repasar `games/types.ts`, `games/asteroids/` y `games/tetris/`.
2. Crear `games/arkanoid/constants.ts` y `games/arkanoid/levels.ts`: medidas, velocidades, puntos, colores, función de multiplicador por nivel y los 5 patrones. Los módulos no guardan estado.
3. Copiar los dos MP3 de `references/templates/started-games/04-arkanoid/assets/sounds/` a `public/assets/arkanoid/`. Agregar `mp3` a las extensiones excluidas en el `matcher` de `proxy.ts`, para que no pasen por la verificación de sesión.
4. Crear `games/arkanoid/sounds.ts`: una función que crea los `Audio` y devuelve cómo reproducir cada sonido y cómo detenerlos todos. El rechazo de `play()` se ignora: sin sonido, el juego sigue.
5. Crear `games/arkanoid/engine.ts`:
   - Reglas: paleta, saque, subpasos, rebotes, bloques, niveles, vidas y fin de partida según las tablas.
   - Teclado: en `window`, solo durante la partida, con `preventDefault` en las teclas del juego. Ignorar `e.repeat`, combinaciones con Ctrl, Alt o Meta, y ESPACIO con el foco en un botón o enlace. Con `←` y `→` a la vez, la paleta no se mueve.
   - Ratón: `pointermove`, `pointerleave` y `pointerdown` en el canvas, solo durante la partida. Escalar las coordenadas con `getBoundingClientRect` y centrar la paleta en el cursor, sin salir del campo. `pointerleave` la lleva al borde si el cursor sale rápido. Lanza solo el botón principal.
   - Ignorar los eventos táctiles y los `pointermove` sin desplazamiento (`movementX` y `movementY` en 0): el navegador puede emitirlos al cerrar la pantalla de pausa y la paleta saltaría.
   - ESPACIO y clic solo actúan con la pelota pegada; durante el juego no quedan en cola.
   - Al cambiar de nivel o perder una vida, la paleta conserva su posición. Las animaciones de rotura en curso terminan.
   - Dibujo: bordes, bloques, roturas, paleta y pelota. La rotura es el contorno del bloque, que crece y se desvanece. Brillo con un trazo ancho translúcido, sin `shadowBlur`.
   - Fin: con 0 vidas, atenuar la escena 1,2 s sin aceptar entrada y después llamar a `onGameOver`.
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida.
   - `pause` detiene el bucle y los sonidos, quita los listeners y vacía las teclas. `resume` reinicia la marca de tiempo.
   - `destroy` hace lo mismo que `pause`, descarta la partida y es idempotente.
6. Crear `games/arkanoid/index.ts` con el `GameModule`. Todavía sin registrar.
7. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('arkanoid', 'Arkanoid', 1000000);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_arkanoid`. Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/`, en un archivo llamado con esa versión seguida de `_add_arkanoid.sql`. No cambia el esquema: no se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila, guardar puntuaciones falla.

8. Registrar `arkanoid` en `games/registry.ts`. Catálogo, detalle, `/jugar`, ranking y Salón de la Fama se activan solos por `isPlayable`.
9. Borrar `components/previews/ArkanoidScene.tsx`, su import y su entrada en `SCENES` (`components/previews/GamePreview.tsx`). En `app/globals.css`, borrar las reglas y los `@keyframes` de `pv-ball`, `pv-paddle` y `pv-brick-1` a `pv-brick-4`. Verificar antes con una búsqueda que ninguna otra escena los use.
10. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado.

## Criterios de aceptación

**Partida**

- [ ] `/juegos/arkanoid/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en 0 puntos, 3 vidas y nivel 1.
- [ ] Las teclas del juego no desplazan la página.
- [ ] El canvas no muestra puntuación, vidas, nivel ni GAME OVER.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida. `Escape` no hace nada.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Una tecla mantenida al pausar no sigue activa al reanudar.
- [ ] Al reanudar con el botón, la paleta no salta: se mueve recién cuando se mueve el ratón.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida con el HUD reiniciado y los 60 bloques del nivel 1.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas del juego funcionan con normalidad en las demás páginas.

**Reglas de Arkanoid**

- [ ] La paleta sigue al ratón y también se mueve con `←` y `→`, sin salir del campo.
- [ ] El ratón apunta bien con el canvas reducido: el centro de la paleta coincide con el cursor.
- [ ] La pelota espera pegada a la paleta y la sigue al empezar, al perder una vida y al cambiar de nivel.
- [ ] ESPACIO y clic lanzan la pelota; con la pelota en juego no hacen nada.
- [ ] Un golpe en el centro de la paleta devuelve la pelota en vertical; en un borde, inclinada hacia ese lado.
- [ ] La velocidad total de la pelota no cambia dentro de un mismo nivel.
- [ ] La pelota rebota en ambos lados y en el techo.
- [ ] Un golpe lateral en un bloque invierte la dirección horizontal; uno por arriba o por abajo, la vertical.
- [ ] Un bloque desaparece con un golpe, con una animación breve de su color.
- [ ] Un bloque suma 10 puntos en el nivel 1 y 20 en el nivel 2.
- [ ] Los niveles 1 a 5 tienen 60, 40, 30, 39 y 39 bloques, con los patrones y colores de esta spec.
- [ ] Romper el último bloque carga el nivel siguiente y actualiza el HUD.
- [ ] Después del nivel 5 sigue el 6, con el patrón del 1 y más velocidad.
- [ ] La función de multiplicador devuelve 1 en el nivel 1, 1,46 en el 5, 1,533 en el 6 y 1,863 en el 10.
- [ ] La paleta con teclado va a 400 px/s en el nivel 1 y a 584 px/s en el 5.
- [ ] Con `dt` de 50 ms y la velocidad del nivel 30, la pelota no atraviesa la paleta ni los bloques.
- [ ] Dejar caer la pelota resta una vida y conserva los bloques rotos y los puntos.
- [ ] Al perder la tercera vida, el HUD muestra 0 vidas, la escena se atenúa 1,2 s sin aceptar entrada y se abre el modal.
- [ ] No hay forma de saltar de nivel.

**Sonido**

- [ ] Rebotar en una pared o en la paleta reproduce `ball-bounce.mp3`.
- [ ] Romper un bloque reproduce `break-sound.mp3` y no el de rebote.
- [ ] Dos sonidos seguidos se superponen sin cortarse.
- [ ] Pausar o salir detiene los sonidos.
- [ ] Si un archivo de sonido no carga, el juego funciona y no hay errores sin capturar.

**Ranking**

- [ ] `games` tiene la fila `arkanoid` con `max_score` 1000000.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `arkanoid`.
- [ ] Como invitado, la marca queda en `av:v1:scores:arkanoid` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/arkanoid` y en `/salon-de-la-fama?juego=arkanoid`.
- [ ] Una puntuación mayor que 1000000 es rechazada por la base.

**Plataforma**

- [ ] `/games` muestra Arkanoid con JUGAR y sin PRÓXIMAMENTE.
- [ ] Asteroids y Tetris se siguen jugando y guardando igual que antes.
- [ ] Snake, Pac-Man y Space Invaders conservan PRÓXIMAMENTE y su animación.
- [ ] No quedan referencias a `ArkanoidScene` ni a las clases `pv-` de Arkanoid en `app/` y `components/`.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación con los sonidos disponibles, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** medidas, patrones, vidas y velocidades de los niveles 1 a 5 de la referencia. Las diferencias están en la tabla de reglas.
- **Sí:** repetir los niveles con más velocidad. Con el final de la referencia, todos los que completen el juego empatarían en 2.080 puntos.
- **Sí:** +5 % por nivel desde el 6, sin tope. La partida siempre termina por dificultad.
- **Sí:** 10 puntos por el número de nivel, en vez de 10 fijos. Premia avanzar.
- **Sí:** `max_score` de 1.000.000. Ninguna partida real se acerca; es el mismo valor de Asteroids.
- **Sí:** rebote según el punto de impacto. El ángulo fijo no permite apuntar y puede dejar la pelota en un bucle.
- **Sí:** corregir el rebote lateral en los bloques. En la referencia siempre se invierte la vertical.
- **Sí:** saque con ESPACIO o clic. El saque inmediato no da tiempo a prepararse.
- **Sí:** la paleta con teclado acelera con el nivel. A velocidad fija, el ratón tendría demasiada ventaja.
- **No:** selector de nivel de la referencia. Es un truco que invalida el ranking.
- **Sí:** aspecto neón dibujado en canvas. Mantiene el estilo de los otros juegos y evita usar sprites sin licencia clara.
- **Sí:** los dos sonidos de la referencia. Se preguntó si incluirlos y el usuario respondió indicando su carpeta; se interpreta como un sí.
- **No:** `cloneNode()` por cada sonido, como en la referencia. Puede pedir el archivo en cada golpe; 4 elementos por turnos bastan.
- **No:** botón de silencio. La plataforma no tiene uno y corresponde a una spec común a todos los juegos.
- **No:** marcador, pausa y reinicio de la referencia. Los aporta la plataforma.
- **Sí:** espera de 1,2 s al terminar, como Asteroids y Tetris. Evita activar GUARDAR con un ESPACIO tardío.

## Riesgos

| Riesgo                                                                      | Mitigación                                                                                                           |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Los MP3 no indican origen ni licencia                                       | Confirmarlos antes de publicar. Están aislados en `public/assets/arkanoid/` y se pueden reemplazar sin tocar reglas. |
| El sonido no se puede silenciar dentro del juego                            | Queda el silencio de la pestaña o del sistema. Un control común iría en otra spec.                                   |
| El navegador bloquea el sonido                                              | La partida empieza con un clic o una tecla, lo que suele habilitarlo. Si falla, el juego sigue sin sonido.           |
| El ratón es más preciso que el teclado                                      | La paleta con teclado acelera con el nivel. El ranking no distingue entre ambos.                                     |
| Se registra el juego sin su fila en `games`                                 | La migración va antes del registro y el plan se detiene sin confirmación.                                            |
| La migración se aplica directo al proyecto remoto                           | Solo inserta una fila y requiere confirmación del usuario.                                                           |
| Un usuario envía una puntuación falsa pero plausible desde la consola       | Aceptado en la SPEC 06.                                                                                              |
| Arkanoid da pocos puntos y pesa menos que los otros juegos en `top_players` | Aceptado; ponderar los juegos sería otra spec.                                                                       |
| "Arkanoid" es un nombre comercial                                           | Ya identificado en la SPEC 01; el nombre visible está aislado en `lib/games.ts` y en la fila de `games`.             |

## Qué **no** entra en esta spec

- Controles táctiles y gamepad.
- Silencio, volumen, música y sonido en los demás juegos.
- Verificación de partidas en el servidor.
- Power-ups, bloques especiales y vidas extra.
- Transición entre niveles.
- Ponderación de puntos entre juegos.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
