# SPEC 09 — Snake: juego jugable con ranking

> **Estado:** Implemented
> **Depende de:** SPEC 05, SPEC 06, SPEC 07
> **Fecha:** 2026-12-23
> **Objetivo:** Hacer jugable Snake en `/juegos/snake/jugar`, con un motor propio en TypeScript y las frutas de `references/templates/source-assets/snake-assets`, con su ranking global.

## Por qué existe esta spec

Snake está en el catálogo como PRÓXIMAMENTE. A diferencia de los juegos anteriores, no hay código de referencia: solo una imagen con frutas y un mapa de recortes. Esta spec define las reglas clásicas con valores concretos y las suma al contrato y al ranking existentes. Es el primer juego que usa imágenes, así que también define cómo se precargan.

## Alcance

**Dentro:**

- Motor de Snake en `games/snake/`, sin React ni dependencias nuevas.
- Tablero de 20×15 celdas con paredes: chocar con el borde o con el cuerpo termina la partida.
- Control con flechas o WASD, con una cola de hasta 2 giros.
- Una fruta a la vez, en una celda libre al azar. Cada una alarga la serpiente una celda.
- 22 frutas y verduras en pixel-art, elegidas al azar; todas valen igual.
- 10 puntos por fruta, multiplicados por el nivel; un nivel nuevo cada 5 frutas.
- Más velocidad en cada nivel, hasta el 17.
- La partida también termina al llenar el tablero.
- Serpiente y tablero neón, dibujados con la paleta de Arcade Vault.
- Precarga de la imagen antes de mostrar JUGAR.
- Corrección del texto del catálogo, que promete control táctil.
- Fila de Snake en la tabla `games`, que habilita su ranking.
- Registro en `games/registry.ts`: el juego deja de mostrarse como PRÓXIMAMENTE.
- Eliminación de la escena de Snake de `components/previews/`, que queda sin uso.

**Fuera de alcance (para futuras specs):**

- Controles táctiles y gamepad.
- Sonido.
- Verificación de partidas en el servidor.
- Tests automatizados.
- Frutas bonus, valores distintos por fruta, obstáculos y power-ups.
- Bordes que se atraviesan.
- Movimiento interpolado entre celdas.

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`    | `title` | `max_score` |
| ------- | ------- | ----------- |
| `snake` | `Snake` | 89700       |

El juego tiene un máximo exacto. El tablero tiene 300 celdas y la serpiente empieza con 3, así que caben 297 frutas:

| Frutas    | Niveles | Cuenta                    | Total  |
| --------- | ------- | ------------------------- | ------ |
| 1 a 295   | 1 a 59  | 5 × 10 × (1 + 2 + … + 59) | 88.500 |
| 296 y 297 | 60      | 2 × 10 × 60               | 1.200  |
| **297**   |         |                           | 89.700 |

Si cambian los puntos, el tamaño del tablero o las frutas por nivel, hay que recalcularlo y actualizar la fila con otra migración.

### Archivos

```
games/
  snake/
    index.ts          precarga la imagen y crea el GameModule
    engine.ts         bucle, estado, entrada, reglas y dibujo
    fruits.ts         recortes de las 22 frutas
    constants.ts      medidas, tiempos, puntos y colores
public/
  assets/
    snake/
      fruits.png
```

### Contrato

Sin cambios en `games/types.ts`. `initialHud` es `{ score: 0, level: 1 }`: no hay VIDAS.

`create` es síncrono, así que la imagen se carga antes. `games/snake/index.ts` exporta una función en lugar del módulo:

```ts
export async function loadSnake(): Promise<GameModule>;
```

Y el registro la llama:

```ts
snake: () => import("@/games/snake").then((m) => m.loadSnake()),
```

Mientras carga, el reproductor muestra CARGANDO…. Si la imagen falla, la promesa se rechaza y muestra NO PUDIMOS CARGAR EL JUEGO, con RECARGAR.

### Reglas y constantes

| Regla                | Valor                                                     |
| -------------------- | --------------------------------------------------------- |
| Tablero              | 20 columnas × 15 filas                                    |
| Celda                | 36 px                                                     |
| Origen del tablero   | (40, 30); ocupa 720×540 px                                |
| Serpiente inicial    | 3 celdas: cabeza en (4, 7), cuerpo en (3, 7) y (2, 7)     |
| Dirección inicial    | Derecha; se mueve apenas empieza la partida               |
| Paso                 | Una celda cada `max(70, 150 − (nivel − 1) × 5)` ms        |
| Nivel                | `floor(frutas / 5) + 1`                                   |
| Crecimiento          | 1 celda por fruta, en el mismo paso en que la come        |
| Fruta nueva          | Celda libre al azar, con la misma probabilidad para todas |
| Tipo de fruta        | Al azar entre las 22, distinto del anterior               |
| Cola de giros        | 2 como máximo; se aplica uno por paso                     |
| Choque con el borde  | Termina la partida                                        |
| Choque con el cuerpo | Termina la partida                                        |
| Tablero lleno        | Termina la partida, con la puntuación máxima              |
| Espera al terminar   | 1,2 s sin aceptar entrada, antes de `onGameOver`          |

Las celdas se indican como (columna, fila), desde 0.

| Nivel    | ms por celda | Celdas por segundo |
| -------- | ------------ | ------------------ |
| 1        | 150          | 6,7                |
| 5        | 130          | 7,7                |
| 10       | 105          | 9,5                |
| 17 y más | 70           | 14,3               |

**Orden de cada paso.**

1. Se toma el primer giro de la cola, si hay, y se calcula la celda siguiente.
2. Si está fuera del tablero u ocupada por el cuerpo, la partida termina y la serpiente no avanza. La última celda de la cola no cuenta como ocupada, porque se libera en ese mismo paso.
3. Si tiene la fruta, la cabeza avanza, la cola se queda, se suman los puntos y después se actualiza el nivel. Si quedan celdas libres, aparece otra fruta; si no, la partida termina.
4. Si no, avanza la cabeza y se quita la última celda.

**Giros.** Una pulsación se compara con el último giro en cola o, si la cola está vacía, con la dirección actual. Se descarta si es la misma dirección o la opuesta, o si ya hay 2 en cola. Así no se puede retroceder sobre el propio cuerpo con dos teclas rápidas.

En el HUD, NIVEL es el nivel de velocidad. Desde el 17 la velocidad no aumenta, pero el nivel y los puntos por fruta siguen subiendo.

### Puntuación

| Evento       | Puntos     |
| ------------ | ---------- |
| Fruta comida | 10 × nivel |

Se usa el nivel vigente antes de contar esa fruta: las 5 primeras valen 10 y la sexta, 20. No hay puntos por tiempo ni por distancia.

### Controles

| Tecla           | Acción            |
| --------------- | ----------------- |
| `↑` `↓` `←` `→` | Girar             |
| `W` `A` `S` `D` | Girar             |
| `P`             | Pausar y reanudar |

`P` es del reproductor; el motor no la escucha. La pantalla de inicio muestra las tres filas. WASD se detecta por posición física (`e.code`).

El `long` de Snake en `lib/games.ts` pasa a ser:

> Guía a la serpiente por la cuadrícula devorando frutas. Cada una te hace más larga y cada cinco aumentan la velocidad. Usa las flechas o WASD, y no choques con los bordes ni contigo mismo.

El `short` no cambia.

### Frutas

`fruits.png` mide 3790×442 px y tiene fondo transparente. Se usa la fila del medio, en pixel-art: `y = 136` y 160 px de alto en todos los recortes.

Las coordenadas de `sprites.js` coinciden con la imagen, pero sus nombres están corridos: por ejemplo, su `banana` recorta la manzana. `games/snake/fruits.ts` usa estos nombres corregidos:

| Fruta        | `x`  | Ancho | Nombre en `sprites.js` |
| ------------ | ---- | ----- | ---------------------- |
| `apple`      | 34   | 110   | `banana`               |
| `banana`     | 186  | 150   | `orange`               |
| `pineapple`  | 378  | 110   | `grape`                |
| `grape`      | 540  | 130   | `garlic`               |
| `pumpkin`    | 712  | 130   | `eggplant`             |
| `turnip`     | 894  | 110   | `strawberry`           |
| `eggplant`   | 1066 | 110   | `cherry`               |
| `strawberry` | 1228 | 130   | `carrot`               |
| `cherry`     | 1400 | 130   | `mushroom`             |
| `carrot`     | 1582 | 110   | `broccoli`             |
| `mushroom`   | 1734 | 150   | `watermelon`           |
| `broccoli`   | 1906 | 150   | `pepper`               |
| `watermelon` | 2068 | 170   | `kiwi`                 |
| `pepper`     | 2250 | 140   | `lemon`                |
| `kiwi`       | 2432 | 130   | `peach`                |
| `lemon`      | 2604 | 130   | `peanut`               |
| `orange`     | 2786 | 110   | `apple`                |
| `peach`      | 2948 | 130   | `tomato`               |
| `peanut`     | 3110 | 150   | `berries`              |
| `raspberry`  | 3302 | 110   | `grapes2`              |
| `tomato`     | 3454 | 150   | `pineapple`            |
| `bowl`       | 3637 | 130   | `melon`                |

Todas se dibujan a escala 0,2 y centradas en su celda: 32 px de alto y entre 22 y 34 de ancho. A esa escala, cada píxel del dibujo ocupa 2 px del canvas. Se desactiva `imageSmoothingEnabled` para conservar los bordes nítidos.

### Colores

Fijos en `games/snake/constants.ts` porque el canvas no resuelve variables CSS:

| Elemento            | Color     | Origen                  |
| ------------------- | --------- | ----------------------- |
| Cuerpo              | `#00f5ff` | `--cy`                  |
| Cabeza              | `#d8f6ff` | `--tx`                  |
| Ojos                | `#0a0a0f` | `--bg`                  |
| Serpiente al chocar | `#4a5a70` | `--faint`               |
| Cuadrícula          | `#12121c` | `--pn`                  |
| Marco del tablero   | `#24505a` | `--edge`                |
| Fondo               | `#000000` | Igual que `.crt-screen` |

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- `dt` se limita a 50 ms.
- El movimiento usa un acumulador de tiempo que conserva el resto entre pasos.
- La serpiente se mueve de celda en celda, sin interpolar.
- Todo el estado vive dentro de `create`. La imagen precargada es de solo lectura y llega al motor como argumento.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/`: `lazy-loading.md` y `preserving-ui-state.md`. Repasar `games/types.ts`, `games/asteroids/` y `games/tetris/`.
2. Corregir el `long` de Snake en `lib/games.ts`. El juego sigue como PRÓXIMAMENTE.
3. Copiar `references/templates/source-assets/snake-assets/fruits.png` a `public/assets/snake/fruits.png`. `proxy.ts` ya excluye los `.png` de la verificación de sesión: no cambia.
4. Crear `games/snake/constants.ts` y `games/snake/fruits.ts`: medidas, tiempos, puntos, colores, las funciones de nivel y de intervalo, y los 22 recortes. Los módulos no guardan estado.
5. Crear `games/snake/engine.ts`, con una función que recibe la imagen y devuelve el `create` del contrato:
   - Reglas: pasos, giros, choques, frutas, niveles y fin de partida según las tablas.
   - Teclado: `keydown` en `window`, solo durante la partida, con `preventDefault` en las teclas del juego. Ignorar `e.repeat` y las combinaciones con Ctrl, Alt o Meta.
   - Dibujo: cuadrícula, marco, fruta y serpiente. La cabeza lleva dos ojos orientados hacia la dirección de avance. Brillo con un trazo ancho translúcido, sin `shadowBlur`.
   - Fin: esperar 1,2 s sin aceptar entrada y después llamar a `onGameOver`. Si fue un choque, la serpiente se dibuja en gris; si llenó el tablero, conserva sus colores.
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida.
   - `pause` detiene el bucle, quita los listeners y vacía la cola de giros. `resume` reinicia la marca de tiempo.
   - `destroy` hace lo mismo que `pause`, descarta la partida y es idempotente.
6. Crear `games/snake/index.ts` con `loadSnake`: crea la imagen con `/assets/snake/fruits.png`, espera `decode()` y devuelve el `GameModule`. Todavía sin registrar.
7. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('snake', 'Snake', 89700);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_snake`. Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/`, en un archivo llamado con esa versión seguida de `_add_snake.sql`. No cambia el esquema: no se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila, guardar puntuaciones falla.

8. Registrar `snake` en `games/registry.ts`. Catálogo, detalle, `/jugar`, ranking y Salón de la Fama se activan solos por `isPlayable`. Como Snake es el primero de `GAMES`, pasa a ser la pestaña inicial del Salón de la Fama.
9. Borrar `components/previews/SnakeScene.tsx`, su import y su entrada en `SCENES` (`components/previews/GamePreview.tsx`). En `app/globals.css`, borrar el comentario, las reglas y los `@keyframes` de `pv-snake`, `pv-apple` y `pv-pop`. Verificar antes con una búsqueda que ninguna otra escena los use.
10. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado.

## Criterios de aceptación

**Partida**

- [ ] `/juegos/snake/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en 0 puntos y nivel 1, sin VIDAS.
- [ ] Las teclas del juego no desplazan la página.
- [ ] El canvas no muestra puntuación, vidas, nivel ni GAME OVER.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Un giro en cola al pausar no se aplica al reanudar.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida con el HUD reiniciado y la serpiente de 3 celdas.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas del juego funcionan con normalidad en las demás páginas.

**Reglas de Snake**

- [ ] El tablero tiene 20×15 celdas cuadradas, con el marco visible completo.
- [ ] La serpiente empieza con 3 celdas en la fila 7, con la cabeza en la columna 4, y avanza hacia la derecha.
- [ ] Las flechas y WASD giran la serpiente en las cuatro direcciones.
- [ ] Pulsar la dirección opuesta no hace nada.
- [ ] Con la serpiente hacia la derecha, pulsar `↑` y `←` dentro de un mismo paso produce los dos giros, en dos pasos seguidos.
- [ ] Una tercera pulsación dentro del mismo paso se descarta.
- [ ] Chocar con cualquiera de los cuatro bordes termina la partida.
- [ ] Chocar con el cuerpo termina la partida.
- [ ] Avanzar a la celda que la cola libera en ese paso no termina la partida.
- [ ] Siempre hay una sola fruta y nunca aparece sobre la serpiente.
- [ ] Comer una fruta alarga la serpiente una celda.
- [ ] Las 5 primeras frutas suman 10 puntos cada una y la sexta, 20.
- [ ] El HUD pasa al nivel 2 con la quinta fruta.
- [ ] La función de intervalo devuelve 150 en el nivel 1, 130 en el 5, 105 en el 10 y 70 en el 17 y en el 60.
- [ ] La velocidad es la misma en monitores de 60 Hz y de 144 Hz.
- [ ] Llenar el tablero termina la partida con 89.700 puntos y sin errores. Se verifica con un estado preparado temporalmente, que no queda en el código.
- [ ] Al chocar, la serpiente se ve gris 1,2 s sin aceptar entrada y después se abre el modal.

**Imágenes**

- [ ] Las 22 frutas se ven completas, sin partes de las vecinas ni deformación.
- [ ] Cada nombre de `games/snake/fruits.ts` corresponde a la fruta que recorta.
- [ ] Dos frutas seguidas nunca son del mismo tipo.
- [ ] Si `fruits.png` no carga, el reproductor muestra NO PUDIMOS CARGAR EL JUEGO y RECARGAR.

**Ranking**

- [ ] `games` tiene la fila `snake` con `max_score` 89700.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `snake`.
- [ ] Como invitado, la marca queda en `av:v1:scores:snake` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/snake` y en `/salon-de-la-fama?juego=snake`.
- [ ] Una puntuación mayor que 89700 es rechazada por la base; 89700 es aceptada.

**Plataforma**

- [ ] `/games` muestra Snake con JUGAR y sin PRÓXIMAMENTE.
- [ ] `/juegos/snake` muestra el texto nuevo, sin mención a pantalla táctil.
- [ ] `/salon-de-la-fama` sin parámetros abre en Snake.
- [ ] Asteroids, Tetris y Arkanoid se siguen jugando y guardando igual que antes.
- [ ] Pac-Man y Space Invaders conservan PRÓXIMAMENTE y su animación.
- [ ] No quedan referencias a `SnakeScene`, `pv-snake`, `pv-apple` ni `pv-pop` en `app/` y `components/`.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación con la imagen disponible, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** reglas clásicas propias. La carpeta de referencia solo trae imágenes, sin código del juego.
- **Sí:** chocar con el borde termina la partida. Es lo clásico y da más tensión al ranking.
- **Sí:** sin vidas. Un choque termina la partida; el HUD ya omite VIDAS desde la SPEC 07.
- **Sí:** 10 puntos por el número de nivel. Con 10 fijos, el máximo sería 2.970 y habría más empates.
- **Sí:** `max_score` de 89.700, el máximo exacto. Quienes llenen el tablero empatarían, pero exige comer 297 frutas sin un error.
- **Sí:** velocidad con tope de 70 ms desde el nivel 17. La serpiente sigue creciendo, así que la dificultad no se estanca.
- **Sí:** cola de 2 giros. Sin ella se pierden pulsaciones rápidas o se puede retroceder sobre el cuerpo.
- **Sí:** se puede entrar en la celda que la cola libera. Es un movimiento válido y evita muertes que parecen injustas.
- **Sí:** al llenar el tablero, el modal dice FIN DEL JUEGO como siempre. Un mensaje de victoria exigiría cambiar el contrato.
- **Sí:** frutas pixel-art de la referencia, con serpiente y tablero neón. No hay sprites de serpiente.
- **Sí:** corregir los nombres de `sprites.js`. Las coordenadas son correctas, pero los nombres no corresponden al dibujo.
- **No:** copiar `sprites.js`. Usa una variable global en `window`; los recortes pasan a TypeScript.
- **No:** las filas de estilo plano y realista de la imagen. La pixel-art es la que indica la referencia y combina mejor con el resto.
- **Sí:** precargar la imagen en el loader. `create` es síncrono y así un fallo usa la pantalla de error que ya existe.
- **Sí:** quitar lo táctil del texto del catálogo. No existe y sigue fuera de alcance.
- **No:** sonido. No se pidió.
- **Sí:** espera de 1,2 s al terminar, como los demás juegos. Permite ver el choque y evita activar botones con teclas tardías.

## Riesgos

| Riesgo                                                                                          | Mitigación                                                                                                                                |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `sprites.js` indica que la imagen sale de Google Snake (spriters-resource.com); no hay licencia | Confirmar los derechos antes de publicar. Está aislada en `public/assets/snake/` y se puede reemplazar junto con `games/snake/fruits.ts`. |
| La imagen pesa 586 KB y solo se usa una de sus tres filas                                       | Se pide solo al abrir el reproductor y el navegador la guarda. Recortarla queda como mejora.                                              |
| Cambiar las reglas deja corto a `max_score`                                                     | El cálculo está en esta spec y cualquier cambio exige otra migración.                                                                     |
| Se registra el juego sin su fila en `games`                                                     | La migración va antes del registro y el plan se detiene sin confirmación.                                                                 |
| La migración se aplica directo al proyecto remoto                                               | Solo inserta una fila y requiere confirmación del usuario.                                                                                |
| Un usuario envía una puntuación falsa pero plausible desde la consola                           | Aceptado en la SPEC 06.                                                                                                                   |
| Snake da pocos puntos y pesa menos que Asteroids y Tetris en `top_players`                      | Aceptado; ponderar los juegos sería otra spec.                                                                                            |

## Qué **no** entra en esta spec

- Controles táctiles y gamepad.
- Sonido.
- Verificación de partidas en el servidor.
- Frutas bonus, obstáculos y power-ups.
- Bordes que se atraviesan.
- Movimiento interpolado.
- Ponderación de puntos entre juegos.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
