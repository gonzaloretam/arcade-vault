# SPEC 07 — Tetris: juego jugable con ranking

> **Estado:** Implemented
> **Depende de:** SPEC 05, SPEC 06
> **Fecha:** 2026-12-23
> **Objetivo:** Hacer jugable Tetris en `/juegos/tetris/jugar`, portando `references/templates/started-games/03-tetris` a TypeScript, con su ranking global.

## Por qué existe esta spec

Tetris está en el catálogo como PRÓXIMAMENTE. Ya existe en JavaScript puro, pero usa variables globales, trae su propio marcador, pausa y tema, y su velocidad se estanca en el nivel 11. Esta spec lo adapta al contrato de la SPEC 05 y lo suma al ranking de la SPEC 06. Es el primer juego sin vidas, así que también ajusta el contrato para ese caso.

## Alcance

**Dentro:**

- Motor de Tetris en `games/tetris/`, sin React ni dependencias nuevas.
- Tablero de 10×20 con las 7 piezas clásicas: I, O, T, S, Z, J y L.
- Reparto por bolsa mezclada: sale una pieza de cada tipo antes de repetir.
- Giro horario con desplazamiento lateral cuando la pieza choca.
- Bajada rápida, caída instantánea y pieza fantasma.
- Puntos por líneas según el nivel; un nivel nuevo cada 10 líneas.
- Caída cada vez más rápida, hasta el nivel 27.
- Próxima pieza y líneas completadas, dibujadas dentro del canvas.
- Aspecto neón con la paleta de Arcade Vault.
- `lives` opcional en el contrato: el HUD omite VIDAS en los juegos que no las usan.
- Fila de Tetris en la tabla `games`, que habilita su ranking.
- Registro en `games/registry.ts`: el juego deja de mostrarse como PRÓXIMAMENTE.
- Eliminación de la escena de Tetris de `components/previews/`, que queda sin uso.

**Fuera de alcance (para futuras specs):**

- Controles táctiles y gamepad.
- Sonido.
- Verificación de partidas en el servidor.
- Tests automatizados.
- La pieza "tuerca" (3×3 con hueco) de la referencia.
- Giro antihorario, pieza guardada y vista de más de una pieza siguiente.
- Tiempo extra para deslizar una pieza apoyada.
- Bonificaciones por giro en T, combos o Tetris consecutivos.
- Animación al completar líneas.

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`     | `title`  | `max_score` |
| -------- | -------- | ----------- |
| `tetris` | `Tetris` | 10000000    |

El juego no tiene un máximo exacto. Completando siempre 4 líneas a la vez, 988 líneas suman 9.840.800 puntos; con la velocidad del nivel 27 en adelante, una partida así no es realista. Con 1.000.000 bastarían unas 310 líneas y se podría rechazar una marca legítima.

### Archivos

```
games/
  tetris/
    index.ts          exporta el GameModule
    engine.ts         bucle, estado, entrada, reglas y dibujo
    pieces.ts         formas, giro y bolsa mezclada
    constants.ts      medidas, tiempos, puntos y colores
```

### Contrato

```ts
// games/types.ts
export type GameHud = {
  score: number;
  /** Sin definir en juegos sin vidas: el HUD omite VIDAS. */
  lives?: number;
  level: number;
};

export type GameModule = {
  width: number;
  height: number;
  /** HUD antes de empezar la partida. */
  initialHud: GameHud;
  /** `keys` separa teclas con espacios: "← →" se muestra como dos teclas. */
  controls: { keys: string; action: string }[];
  create: (canvas: HTMLCanvasElement, callbacks: GameCallbacks) => GameEngine;
};
```

| Juego     | `initialHud`                       |
| --------- | ---------------------------------- |
| Asteroids | `{ score: 0, lives: 3, level: 1 }` |
| Tetris    | `{ score: 0, level: 1 }`           |

`GameCallbacks` y `GameEngine` no cambian. Mientras el módulo carga, el HUD muestra puntuación 0 y nivel 1, sin VIDAS.

### Reglas y constantes

| Regla                     | Valor                                                 | Referencia                     |
| ------------------------- | ----------------------------------------------------- | ------------------------------ |
| Tablero                   | 10 columnas × 20 filas                                | Igual                          |
| Celda                     | 28 px                                                 | 30 px; se reduce para el marco |
| Origen del tablero        | (260, 20); ocupa 280×560 px                           | Canvas propio de 300×600       |
| Piezas                    | 7 clásicas                                            | 8, con la "tuerca"             |
| Reparto                   | Bolsa de 7 mezclada; al vaciarse se mezcla otra       | Azar puro                      |
| Aparición                 | Fila 0, columna `5 − floor(ancho de la matriz / 2)`   | Igual                          |
| Giro                      | Horario; prueba desplazar 0, −1, +1, −2 y +2 columnas | Igual                          |
| Nivel                     | `floor(líneas / 10) + 1`                              | Igual                          |
| Caída, niveles 1 a 11     | `1000 − (nivel − 1) × 90` ms por fila                 | Igual                          |
| Caída, nivel 12 y mayores | `max(20, 100 − (nivel − 11) × 5)` ms por fila         | Fija en 100 ms                 |
| Fijación                  | En el paso de caída en que la pieza no puede bajar    | Igual                          |
| `↓` con la pieza apoyada  | La fija al instante                                   | Igual                          |
| Repetición de `←` `→`     | Primera a los 170 ms; luego cada 50 ms                | La del sistema operativo       |
| Repetición de `↓`         | Cada 50 ms, sin espera inicial                        | La del sistema operativo       |
| Espera al terminar        | 1,2 s con las piezas atenuadas, antes de `onGameOver` | Inmediato                      |

Formas, en su orientación inicial y con su matriz para girar:

```
I ....   O ##   T .#.   S .##   Z ##.   J #..   L ..#
  ####     ##     ###     ##.     .##     ###     ###
  ....            ...     ...     ...     ...     ...
  ....
```

La partida termina cuando una pieza nueva aparece sobre celdas ocupadas. Esa pieza no se dibuja.

En el HUD, NIVEL es el nivel de velocidad. No hay VIDAS.

### Puntuación

| Evento                         | Puntos      |
| ------------------------------ | ----------- |
| 1 línea                        | 100 × nivel |
| 2 líneas a la vez              | 300 × nivel |
| 3 líneas a la vez              | 500 × nivel |
| 4 líneas a la vez              | 800 × nivel |
| Cada fila bajada con `↓`       | 1           |
| Cada fila bajada con `ESPACIO` | 2           |

Se usa el nivel vigente antes de sumar esas líneas. La caída automática no da puntos.

### Controles

| Tecla     | Acción            |
| --------- | ----------------- |
| `←` `→`   | Mover             |
| `↑` `X`   | Girar             |
| `↓`       | Bajar rápido      |
| `ESPACIO` | Caída instantánea |
| `P`       | Pausar y reanudar |

`P` es del reproductor; el motor no la escucha. La pantalla de inicio muestra las cinco filas.

### Colores

Fijos en `games/tetris/constants.ts` porque el canvas no resuelve variables CSS:

| Elemento           | Color     | Origen                         |
| ------------------ | --------- | ------------------------------ |
| Pieza I            | `#00f5ff` | `--cy`                         |
| Pieza O            | `#f5ff00` | `--ye`                         |
| Pieza T            | `#b48aff` | Violeta del catálogo           |
| Pieza S            | `#00ff88` | `--gr`                         |
| Pieza Z            | `#ff006e` | `--mg`                         |
| Pieza J            | `#4d8bff` | Nuevo; la paleta no tiene azul |
| Pieza L            | `#ff9a4a` | `--bronze`                     |
| Fondo              | `#000000` | Igual que `.crt-screen`        |
| Cuadrícula         | `#12121c` | `--pn`                         |
| Marco del tablero  | `#24505a` | `--edge`                       |
| Rótulos            | `#6f8a99` | `--dim`                        |
| Cantidad de líneas | `#d8f6ff` | `--tx`                         |
| Piezas al terminar | `#4a5a70` | `--faint`                      |

La pieza fantasma usa el color de su pieza con opacidad 0,2.

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- Lateral izquierdo: rótulo "LÍNEAS" y cantidad, centrados en x = 130. Lateral derecho: rótulo "SIGUIENTE" y la próxima pieza en un recuadro de 4×4 celdas, centrados en x = 670.
- `dt` se limita a 50 ms.
- La caída usa un acumulador que conserva el resto y admite varios pasos por cuadro. Vuelve a 0 con cada pieza nueva.
- Todo el estado vive dentro de `create`.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/`: `lazy-loading.md` y `preserving-ui-state.md`. Repasar `games/types.ts` y `games/asteroids/`.
2. Adaptar el contrato; Asteroids sigue funcionando igual:
   - `games/types.ts`: `lives` opcional e `initialHud` obligatorio.
   - `games/asteroids/index.ts`: declarar su `initialHud` con `INITIAL_LIVES`.
   - `games/asteroids/engine.ts`: tipar su `hud` interno como `Required<GameHud>`, porque resta vidas.
   - `components/Player.tsx`: quitar `INITIAL_HUD`. Guardar el HUD como `GameHud | null`; con `null` se muestra `module.initialHud` o, si todavía carga, `{ score: 0, level: 1 }`. La limpieza de `useLayoutEffect` lo devuelve a `null`. `HudBar` omite VIDAS si `lives` no está definido.
3. Crear `games/tetris/constants.ts` y `games/tetris/pieces.ts`: medidas, tiempos, puntos, colores, función de intervalo de caída, formas, giro horario y bolsa mezclada con Fisher-Yates. Los módulos no guardan estado.
4. Crear `games/tetris/engine.ts`:
   - Reglas: choque, giro, fijación, líneas, nivel, caída y fin de partida según las tablas.
   - Entrada: teclado en `window` solo durante la partida, con `preventDefault` en las teclas del juego. Ignorar `e.repeat`, combinaciones con Ctrl, Alt o Meta, y ESPACIO con el foco en un botón o enlace.
   - Las pulsaciones se encolan y se aplican en orden en el siguiente cuadro, así un toque corto no se pierde. Girar y ESPACIO actúan una vez por pulsación.
   - Repetición propia de `←`, `→` y `↓` por tiempo. Con `←` y `→` a la vez manda la última pulsada; al soltarla sigue la otra, tras otros 170 ms. `↓` mantenida continúa con la pieza siguiente, como en la referencia.
   - Dibujo: cuadrícula, marco, bloques, fantasma, pieza actual, líneas y próxima pieza. Brillo con un trazo ancho translúcido, sin `shadowBlur`.
   - Fin: atenuar las piezas 1,2 s sin aceptar teclas y después llamar a `onGameOver`.
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida.
   - `pause` detiene el bucle, quita los listeners y vacía teclas, cola y repeticiones. `resume` reinicia la marca de tiempo.
   - `destroy` es idempotente.
5. Crear `games/tetris/index.ts` con el `GameModule`. Todavía sin registrar.
6. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('tetris', 'Tetris', 10000000);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_tetris`. Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/`, en un archivo llamado con esa versión seguida de `_add_tetris.sql`. No cambia el esquema: no se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila, guardar puntuaciones falla.

7. Registrar `tetris` en `games/registry.ts`. Catálogo, detalle, `/jugar`, ranking y Salón de la Fama se activan solos por `isPlayable`.
8. Borrar `components/previews/TetrisScene.tsx`, su import y su entrada en `SCENES` (`components/previews/GamePreview.tsx`). En `app/globals.css`, borrar las reglas y los `@keyframes` de `pv-board`, `pv-z`, `pv-o`, `pv-line` y `pv-drop`. Verificar antes con una búsqueda que ninguna otra escena los use.
9. Actualizar "Agregar un juego" en `README.md`: incluir `initialHud` en el `GameModule` y usar en el ejemplo de registro un juego que siga sin motor.
10. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado.

## Criterios de aceptación

**Partida**

- [ ] `/juegos/tetris/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en 0 puntos y nivel 1, sin VIDAS.
- [ ] Las teclas del juego no desplazan la página.
- [ ] El canvas no muestra puntuación, vidas, nivel ni GAME OVER.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Una tecla mantenida al pausar no sigue activa al reanudar.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida con el HUD reiniciado, el tablero vacío y 0 líneas.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas del juego funcionan con normalidad en las demás páginas.

**Reglas de Tetris**

- [ ] El tablero tiene 10 columnas y 20 filas, sin deformarse: las celdas son cuadradas.
- [ ] Las primeras 7 piezas son todas distintas, y también las 7 siguientes. Nunca aparece la "tuerca".
- [ ] La pieza que entra es la que mostraba SIGUIENTE.
- [ ] `←` y `→` mueven una columna por toque; mantenidas, repiten tras una breve espera.
- [ ] `↑` y `X` giran la pieza en sentido horario, una vez por pulsación aunque se mantengan.
- [ ] Una pieza I vertical pegada a una pared puede girar: se desplaza hasta 2 columnas.
- [ ] `↓` baja la pieza más rápido y suma 1 punto por fila; apoyada, la fija al instante.
- [ ] `ESPACIO` lleva la pieza hasta la posición de la fantasma, la fija y suma 2 puntos por fila. Mantenida, no suelta la siguiente.
- [ ] La pieza fantasma muestra siempre dónde va a caer la pieza actual.
- [ ] En el nivel 1, completar 1, 2, 3 o 4 líneas a la vez suma 100, 300, 500 u 800 puntos, además de los de bajada.
- [ ] Las filas completas desaparecen, las de arriba bajan y LÍNEAS aumenta en el canvas.
- [ ] Al llegar a 10 líneas el HUD pasa a nivel 2 y las piezas caen más rápido.
- [ ] La función de intervalo devuelve 1000 ms en el nivel 1, 910 en el 2, 100 en el 11, 95 en el 12 y 20 desde el 27.
- [ ] Cuando una pieza nueva no cabe, las piezas se atenúan 1,2 s, las teclas no actúan y después se abre el modal.

**Ranking**

- [ ] `games` tiene la fila `tetris` con `max_score` 10000000.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `tetris`.
- [ ] Como invitado, la marca queda en `av:v1:scores:tetris` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/tetris` y en `/salon-de-la-fama?juego=tetris`.
- [ ] Una puntuación mayor que 10000000 es rechazada por la base.

**Plataforma**

- [ ] `/games` muestra Tetris con JUGAR y sin PRÓXIMAMENTE.
- [ ] Asteroids se sigue jugando y guardando igual que antes, con 3 vidas en el HUD antes y después de pulsar JUGAR.
- [ ] Snake, Arkanoid, Pac-Man y Space Invaders conservan PRÓXIMAMENTE y su animación.
- [ ] No quedan referencias a `TetrisScene` ni a las clases `pv-` de Tetris en `app/` y `components/`.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** reglas y puntos de la referencia, salvo las diferencias marcadas en la tabla de reglas.
- **No:** pieza "tuerca". Decisión del usuario; quedan las 7 clásicas.
- **Sí:** bolsa mezclada en vez de azar puro. Reduce el peso de la suerte en el ranking.
- **Sí:** seguir acelerando después del nivel 11, hasta 20 ms en el 27. Con el tope de 100 ms, un experto podría jugar sin fin.
- **Sí:** fijación sin tiempo extra. Fiel a la referencia y con menos reglas; la dificultad crece con la velocidad.
- **Sí:** `lives` opcional e `initialHud` por juego. Tetris no tiene vidas y mostrar un valor inventado confunde.
- **Sí:** `max_score` de 10.000.000. Es holgado; subirlo después exigiría otra migración.
- **Sí:** mismas teclas que la referencia, con repetición propia. La del sistema varía entre equipos y sería injusta.
- **No:** giro antihorario. El usuario prefirió mantener las teclas originales.
- **Sí:** el acumulador de caída vuelve a 0 con cada pieza. En la referencia, tras ESPACIO la pieza nueva podía bajar antes de tiempo.
- **Sí:** líneas y próxima pieza dentro del canvas. Son propias de Tetris y no corresponden al HUD común.
- **Sí:** aspecto neón. Reemplaza los tonos pastel; se agrega un azul para la J porque la paleta no tiene uno.
- **Sí:** celdas de 28 px. A 30 px el tablero ocupa todo el alto y el marco queda cortado.
- **Sí:** espera de 1,2 s al terminar, como Asteroids. Evita activar GUARDAR con un ESPACIO tardío.
- **No:** marcador, pausa, reinicio y tema claro de la referencia. Los aporta la plataforma o no existen en ella.
- **No:** sonido. La referencia no tiene.

## Riesgos

| Riesgo                                                                            | Mitigación                                                                                                   |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| El cambio de contrato rompe Asteroids                                             | `initialHud` es obligatorio, así que el compilador detecta el olvido. Hay un criterio de regresión.          |
| Se registra el juego sin su fila en `games`                                       | La migración va antes del registro y el plan se detiene sin confirmación.                                    |
| La migración se aplica directo al proyecto remoto                                 | Solo inserta una fila y requiere confirmación del usuario.                                                   |
| Un usuario envía una puntuación falsa pero plausible desde la consola             | Aceptado en la SPEC 06. El tope de Tetris permite valores falsos hasta 10 veces mayores que el de Asteroids. |
| La escala de puntos difiere de Asteroids y puede dominar la suma de `top_players` | Aceptado; ponderar los juegos sería otra spec.                                                               |
| Desde el nivel 27 la pieza cruza el tablero en 0,4 s y casi no se puede mover     | Es intencional: garantiza que la partida termine.                                                            |
| "Tetris" es un nombre comercial                                                   | Ya identificado en la SPEC 01; el nombre visible está aislado en `lib/games.ts` y en la fila de `games`.     |

## Qué **no** entra en esta spec

- Controles táctiles y gamepad.
- Sonido.
- Verificación de partidas en el servidor.
- Pieza "tuerca", giro antihorario, pieza guardada y más piezas siguientes.
- Tiempo extra de fijación y bonificaciones avanzadas.
- Animación al completar líneas.
- Ponderación de puntos entre juegos.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
