# SPEC frogger/01 — Frogger: juego jugable con ranking

> **Estado:** Draft
> **Depende de:** SPEC 05, SPEC 06, SPEC 07, SPEC 11
> **Fecha:** 2026-12-29
> **Objetivo:** Hacer jugable Frogger en `/juegos/frogger/jugar`, con un motor propio en TypeScript dibujado en canvas, controles táctiles y su ranking global.

## Por qué existe esta spec

Frogger no está en el catálogo y no hay código de referencia: se construye desde cero. Aporta una mecánica que la plataforma no tiene, cruzar carriles en movimiento contra el reloj.

Reemplaza a la versión del 2026-05-20, escrita para otra arquitectura. Conserva su mecánica: carretera, río, tortugas que se sumergen, 5 bocas, 3 vidas, temporizador y puntos. Cambian la integración con la plataforma y los valores que se contradecían; ver "Decisiones".

## Alcance

**Dentro:**

- Motor de Frogger en `games/frogger/`, sin React ni dependencias nuevas.
- Tablero de 16×14 celdas: salida, 5 carriles de carretera, franja segura, 6 carriles de río y fila de metas.
- Saltos de una celda en cuatro direcciones, con animación de 120 ms.
- Coches y camiones que matan al contacto.
- Troncos y tortugas que transportan a la rana; caer al agua mata.
- Tortugas que se sumergen por ciclos y dejan de sostener.
- 5 bocas de meta. Llenarlas completa la ronda y sube el nivel.
- Temporizador por rana, con barra en el canvas.
- 3 vidas; la partida termina al perder la última.
- Cada nivel acelera los carriles y acorta el tiempo.
- Aspecto neón con primitivas de canvas, sin imágenes.
- Controles táctiles: botonera con cruceta, declarada en `touch`.
- `GameId` y ficha de Frogger en `lib/games.ts`.
- Fila de Frogger en la tabla `games`, que habilita su ranking.
- Registro en `games/registry.ts`.

**Fuera de alcance (para futuras specs):**

- Mosca en las bocas, cocodrilos y otros eventos.
- Partículas y animaciones de muerte elaboradas.
- Skins: las propone el agente `skin-designer` al terminar.
- Sonido.
- Gamepad.
- Verificación de partidas en el servidor.
- Tests automatizados.

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`      | `title`   | `max_score` |
| --------- | --------- | ----------- |
| `frogger` | `Frogger` | 100000      |

Máximo por ronda:

| Concepto                | Cuenta  | Puntos    |
| ----------------------- | ------- | --------- |
| Filas nuevas            | 13 × 10 | 130       |
| Bocas                   | 5 × 50  | 250       |
| Tiempo restante         | 5 × 130 | 650       |
| Ronda completa          | 1 × 200 | 200       |
| **Total de una ronda**  |         | **1.230** |
| **81 rondas perfectas** | × 81    | 99.630    |

La bonificación de tiempo no pasa de 130: el cruce más corto son 13 saltos de 120 ms, 1,56 s, y quedan 13 segundos enteros de 15. En el nivel 81 los carriles van a 13 veces la velocidad inicial, así que ninguna partida legítima llega al tope.

### Archivos

```
games/
  frogger/
    index.ts          exporta el GameModule
    engine.ts         bucle, estado, entrada, reglas y fin de partida
    lanes.ts          carriles, posición de sus objetos y ciclo de las tortugas
    draw.ts           dibujo del tablero, los objetos y la rana
    constants.ts      medidas, tiempos, puntos y colores
```

### Contrato

Sin cambios en `games/types.ts`. `initialHud` es `{ score: 0, lives: 3, level: 1 }`.

En el HUD, NIVEL es la ronda en curso, sin tope. VIDAS incluye la que está en juego.

### Ficha del catálogo

`"frogger"` se agrega a `GameId`, y esta entrada, al final de `GAMES`:

| Campo      | Valor                                                                                                                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`       | `frogger`                                                                                                                                                                                                                                    |
| `title`    | Frogger                                                                                                                                                                                                                                      |
| `category` | Arcade                                                                                                                                                                                                                                       |
| `icon`     | 🐸                                                                                                                                                                                                                                           |
| `color`    | `#00ff88`                                                                                                                                                                                                                                    |
| `short`    | Cruza la carretera y el río sin convertirte en papilla.                                                                                                                                                                                      |
| `long`     | Guía a tu rana por una carretera repleta de coches y un río de troncos y tortugas. Llena las cinco bocas del otro lado para completar la ronda: cada nivel acelera el tráfico y acorta el tiempo. Usa las flechas, WASD o la cruceta táctil. |

### Medidas

| Elemento           | Valor                                                      |
| ------------------ | ---------------------------------------------------------- |
| Área lógica        | 800×600                                                    |
| Celda              | 40 px                                                      |
| Tablero            | 16 columnas × 14 filas: 640×560 px                         |
| Origen del tablero | (80, 40)                                                   |
| Barra de tiempo    | (80, 14), 640×12 px; por encima del tablero, no tapa metas |
| Inicio de la rana  | Columna 7, fila 13 (la izquierda de las dos centrales)     |
| Cuerpo de la rana  | 24 px de ancho para los choques, centrado en su celda      |

**Filas**, de arriba hacia abajo:

| Fila   | Zona           |
| ------ | -------------- |
| 0      | Metas          |
| 1 a 6  | Río            |
| 7      | Franja segura  |
| 8 a 12 | Carretera      |
| 13     | Salida, segura |

**Fila de metas.** `#` es pared y `B`, boca; cada boca ocupa 2 columnas:

```
#BB#BB#BB#BB#BB#
```

Bocas en las columnas 1–2, 4–5, 7–8, 10–11 y 13–14.

### Reglas y constantes

| Regla                     | Valor                                                   |
| ------------------------- | ------------------------------------------------------- |
| Vidas                     | 3                                                       |
| Duración del salto        | 120 ms                                                  |
| Saltos en espera          | 1; se guarda si se pulsa durante un salto               |
| Tiempo por rana           | `max(8, 15 − 0,5 × (nivel − 1))` segundos               |
| Velocidad de los carriles | `velocidad base × (1 + 0,15 × (nivel − 1))`, sin tope   |
| Ciclo de las tortugas     | 3 s visibles y 1,5 s sumergidas; no cambia con el nivel |
| Aviso antes de sumergirse | Últimos 0,5 s visibles, parpadeando; todavía sostienen  |
| Pausa al perder una vida  | 0,8 s con todo detenido                                 |
| Pausa al completar ronda  | 1 s con todo detenido y las bocas parpadeando           |
| Espera al terminar        | 1,2 s con la escena atenuada, antes de `onGameOver`     |

El tiempo por rana llega a 8 s en el nivel 15. Vuelve a su valor completo al perder una vida, al ocupar una boca y al empezar una ronda.

### Carriles

Cada carril es un circuito de 20 columnas del que se ven 16. "Inicios" son las columnas del circuito donde empieza cada objeto. Su borde izquierdo en el tablero, en columnas, es:

`((inicio + sentido × distancia recorrida) mod 20) − 4`

con el módulo siempre positivo y `sentido` −1 para `←` y 1 para `→`. Como ningún objeto mide más de 4 columnas, entra y sale siempre fuera de la vista. El dibujo se recorta al tablero.

| Fila | Objeto   | Ancho | Inicios      | Sentido | Velocidad base |
| ---- | -------- | ----- | ------------ | ------- | -------------- |
| 1    | Tronco   | 2     | 0, 5, 10, 15 | →       | 105 px/s       |
| 2    | Tronco   | 4     | 0, 6, 13     | ←       | 180 px/s       |
| 3    | Tortugas | 2     | 0, 5, 10, 15 | →       | 75 px/s        |
| 4    | Tronco   | 4     | 0, 7, 13     | ←       | 120 px/s       |
| 5    | Tronco   | 3     | 0, 6, 13     | →       | 60 px/s        |
| 6    | Tortugas | 3     | 0, 5, 10, 15 | ←       | 90 px/s        |
| 8    | Camión   | 3     | 0, 7, 13     | ←       | 105 px/s       |
| 9    | Coche    | 1     | 0, 10        | →       | 240 px/s       |
| 10   | Camión   | 2     | 0, 7, 14     | ←       | 150 px/s       |
| 11   | Coche    | 1     | 0, 7, 13     | →       | 120 px/s       |
| 12   | Coche    | 1     | 0, 5, 10, 15 | ←       | 90 px/s        |

En los carriles de tortugas, el grupo `i` (0 a 3, en el orden de los inicios) empieza su ciclo adelantado `i × 1,125 s`, así que nunca se sumergen todos a la vez.

Los carriles vuelven a su posición inicial al empezar una ronda. Al perder una vida u ocupar una boca siguen desde donde estaban.

### Movimiento de la rana

- Cada pulsación es un salto de una celda. Mantener la tecla no repite.
- Un salto que saldría del tablero se ignora: hacia abajo desde la fila 13, o de lado si la columna de destino es menor que 0 o mayor que 15.
- Durante el salto no se evalúan choques ni agua, y el carril no arrastra a la rana. Todo se resuelve al aterrizar.
- En el río, la rana posada se mueve con su apoyo: su columna deja de ser entera y los saltos parten de esa posición.
- Al aterrizar en la fila 7, la columna se redondea a la más cercana, entre 0 y 15. Desde ahí hacia abajo siempre es entera.

### Orden de cada subpaso

Dos cálculos usan el centro de la rana, que es su columna + 0,5.

1. Avanzan los carriles, los ciclos de las tortugas y el temporizador.
2. Si la rana está saltando, avanza el salto. Si está posada en el río, la arrastra su apoyo.
3. Si la rana está posada, incluso si acaba de aterrizar, se evalúa su fila:
   - **Carretera:** muere si sus 24 px de cuerpo se superponen con un vehículo.
   - **Río:** muere si su centro no está sobre un tronco o un grupo de tortugas no sumergido, o si su centro sale del tablero (menor que 0 o mayor que 16).
   - **Metas:** si su centro está en una boca libre, la ocupa. En una pared o una boca ocupada, muere.
4. Si la rana sigue viva, no ocupó una boca en este subpaso y el temporizador llegó a 0, muere, aunque esté saltando.
5. Si está posada y hay un salto en espera, empieza.

**Perder una vida.** La vida se resta en el momento. Tras la pausa, si quedan vidas, la rana vuelve al inicio con el tiempo completo. Las bocas ocupadas se conservan. Con 0 vidas se pasa a la espera final, sin la pausa de 0,8 s.

**Ocupar una boca.** Suma sus puntos y la rana vuelve al inicio de inmediato, con el tiempo completo y sin salto en espera.

**Completar la ronda.** Con la quinta boca se suman además los puntos de ronda. Tras la pausa se vacían las bocas, sube el nivel y se reinician carriles, rana y tiempo. Se conservan puntuación y vidas.

### Puntuación

| Evento                                        | Puntos                          |
| --------------------------------------------- | ------------------------------- |
| Llegar a una fila por primera vez en la ronda | 10                              |
| Ocupar una boca                               | 50                              |
| Tiempo restante al ocupar una boca            | Segundos enteros restantes × 10 |
| Completar la ronda                            | 200                             |

La fila más alta alcanzada se recuerda durante toda la ronda, también al perder una vida u ocupar una boca. Se suma al aterrizar con vida; la fila 0 cuenta solo si se ocupa una boca. Son 130 puntos por ronda como máximo.

### Controles

| Tecla           | Acción            |
| --------------- | ----------------- |
| `↑` `↓` `←` `→` | Saltar            |
| `W` `A` `S` `D` | Saltar            |
| `P`             | Pausar y reanudar |

`P` es del reproductor; el motor no la escucha. La pantalla de inicio muestra las tres filas. WASD se detecta por posición física (`e.code`).

### Controles táctiles

`type: "buttons"`:

| `slot`  | `action` | `text` | `label`               | Al mantener |
| ------- | -------- | ------ | --------------------- | ----------- |
| `up`    | `up`     | ↑      | Saltar hacia arriba   | No repite   |
| `down`  | `down`   | ↓      | Saltar hacia abajo    | No repite   |
| `left`  | `left`   | ←      | Saltar a la izquierda | No repite   |
| `right` | `right`  | →      | Saltar a la derecha   | No repite   |

`hints` de la pantalla de inicio:

| Teclas    | Acción |
| --------- | ------ |
| `↑ ↓ ← →` | Saltar |

### Colores

Fijos en `games/frogger/constants.ts` porque el canvas no resuelve variables CSS:

| Elemento                     | Color                           | Origen                  |
| ---------------------------- | ------------------------------- | ----------------------- |
| Fondo                        | `#000000`                       | Igual que `.crt-screen` |
| Carretera                    | `#12121c`                       | `--pn`                  |
| Líneas entre carriles        | `#4a5a70`                       | `--faint`               |
| Río                          | `#06224a`                       | Nuevo                   |
| Franja segura y salida       | `#0c3b24`                       | Nuevo                   |
| Pared de metas               | `#145c36`                       | Nuevo                   |
| Interior de una boca         | `#06224a`                       | Igual que el río        |
| Borde de una boca            | `#ffd700`                       | `--gold`                |
| Coches, filas 12, 11 y 9     | `#ff006e`, `#f5ff00`, `#00f5ff` | `--mg`, `--ye`, `--cy`  |
| Camión: caja / cabina        | `#d8e4ee` / `#ff9a4a`           | `--silver`, `--bronze`  |
| Ruedas                       | `#4a5a70`                       | `--faint`               |
| Tronco / vetas               | `#9a5b2e` / `#6b3c1c`           | Nuevos                  |
| Tortuga: caparazón / escamas | `#2fa36b` / `#0c3b24`           | Nuevo / franja segura   |
| Rana                         | `#00ff88`                       | `--gr`                  |
| Rana al morir                | `#ff006e`                       | `--mg`                  |
| Ojos / pupilas               | `#ffffff` / `#0a0a0f`           | Nuevo / `--bg`          |
| Barra de tiempo              | `#00ff88`, `#f5ff00`, `#ff006e` | `--gr`, `--ye`, `--mg`  |

### Dibujo

- **Coche.** Rectángulo redondeado de 34×24 px con cuatro ruedas y parabrisas hacia su sentido.
- **Camión.** Caja y cabina de 28 px de alto; la cabina ocupa los 26 px delanteros.
- **Tronco.** Rectángulo redondeado de 30 px de alto con tres vetas horizontales.
- **Tortugas.** Un caparazón de 15 px de radio por celda, con cabeza hacia su sentido. En el aviso alternan cada 0,1 s entre opacidad 1 y 0,5. Sumergidas, solo el contorno con opacidad 0,25.
- **Rana.** Elipse de 28×24 px con dos ojos y cuatro patas, orientada hacia el último salto. En el salto, las patas se extienden y la posición se interpola de forma lineal. Empieza mirando hacia arriba.
- **Muerte.** La rana se ve en su color de muerte, con una X en lugar de cada ojo, durante la pausa o la espera final.
- **Boca ocupada.** Una rana quieta en el centro de la boca.
- **Bocas al completar la ronda.** Sus ranas alternan visibles y ocultas cada 0,125 s.
- **Barra de tiempo.** Se vacía hacia la izquierda. Verde con más del 50 % del tiempo, amarilla con más del 25 % y magenta con el resto.
- Brillo con un trazo ancho translúcido, sin `shadowBlur`.

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- `dt` se limita a 50 ms.
- Cada cuadro se divide en subpasos en los que ningún objeto avanza más de 8 px.
- Todo el estado vive dentro de `create`.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/`: `lazy-loading.md` y `preserving-ui-state.md`. Repasar `games/types.ts`, `games/asteroids/` y `games/snake/`.
2. Agregar `frogger` a `GameId` y a `GAMES` en `lib/games.ts`. Aparece como PRÓXIMAMENTE, sin vista previa: `GamePreview` no muestra nada si no hay escena.
3. Crear `games/frogger/constants.ts` y `games/frogger/lanes.ts`: medidas, tiempos, puntos, colores, fórmulas por nivel, la tabla de carriles, la posición de los objetos y el ciclo de las tortugas. Los módulos no guardan estado.
4. Crear `games/frogger/draw.ts` según "Dibujo".
5. Crear `games/frogger/engine.ts`:
   - Estados: jugando, vida perdida, ronda completa y final.
   - Reglas: subpasos en el orden indicado, saltos, apoyo, choques, bocas, tiempo, vidas y niveles.
   - Teclado: `keydown` en `window`, solo durante la partida, con `preventDefault` en las teclas del juego. Ignorar `e.repeat` y las combinaciones con Ctrl, Alt o Meta.
   - `press` comparte la lógica del teclado y se ignora sin una partida en curso, con acciones desconocidas y durante las pausas del juego. `release` no hace nada.
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida, tras la espera final.
   - `pause` detiene el bucle, quita los listeners y borra el salto en espera. `resume` reinicia la marca de tiempo.
   - `destroy` hace lo mismo que `pause`, descarta la partida y es idempotente.
6. Crear `games/frogger/index.ts` con el `GameModule`, incluido `touch`. Todavía sin registrar.
7. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('frogger', 'Frogger', 100000);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_frogger`. Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/`, en un archivo llamado con esa versión seguida de `_add_frogger.sql`. No cambia el esquema: no se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila, guardar puntuaciones falla.

8. Registrar `frogger` en `games/registry.ts`. Catálogo, detalle, `/jugar`, ranking y Salón de la Fama se activan solos por `isPlayable`.
9. En `CLAUDE.md`, agregar Frogger a la lista de jugables.
10. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil en vertical y en horizontal.

## Criterios de aceptación

**Partida**

- [ ] `/juegos/frogger/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en 0 puntos, 3 vidas y nivel 1.
- [ ] Las teclas del juego no desplazan la página.
- [ ] El canvas no muestra puntuación, vidas, nivel ni GAME OVER; sí la barra de tiempo.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida, incluidos el temporizador y las tortugas.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Un salto en espera al pausar no se ejecuta al reanudar.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida con el HUD reiniciado y las bocas vacías.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas del juego funcionan con normalidad en las demás páginas.

**Rana y tablero**

- [ ] Se distinguen salida, carretera, franja segura, río y metas, con 5 bocas de 2 celdas.
- [ ] La rana empieza en la columna 7 de la fila 13.
- [ ] Las flechas y WASD saltan una celda por pulsación en 120 ms; mantener la tecla no repite.
- [ ] Una pulsación durante un salto se ejecuta al aterrizar; una segunda se ignora.
- [ ] La rana no puede saltar fuera del tablero.
- [ ] Al volver del río a la franja segura, la rana queda alineada con una columna.

**Carretera y río**

- [ ] Los 11 carriles coinciden con la tabla: objeto, ancho, sentido y velocidad.
- [ ] Los objetos salen por un borde y entran por el otro sin aparecer ni desaparecer a la vista.
- [ ] El contacto con un coche o un camión quita una vida.
- [ ] Los troncos y las tortugas visibles transportan a la rana.
- [ ] Caer al agua quita una vida.
- [ ] Las tortugas parpadean 0,5 s, se sumergen 1,5 s y vuelven; si la rana sigue encima al sumergirse, pierde una vida.
- [ ] Ser arrastrada fuera del tablero quita una vida.

**Metas, tiempo y niveles**

- [ ] Una boca libre queda ocupada, suma 50 más 10 por segundo entero restante y la rana vuelve al inicio.
- [ ] Una pared o una boca ocupada quita una vida.
- [ ] Agotar el tiempo quita una vida.
- [ ] El tiempo vuelve a completarse al perder una vida, al ocupar una boca y al empezar una ronda.
- [ ] Una fila nueva suma 10 una sola vez por ronda.
- [ ] La quinta boca suma además 200, vacía las bocas y sube el nivel, con las mismas vidas.
- [ ] En el nivel 2 los carriles van un 15 % más rápido que en el 1 y el tiempo es de 14,5 s.
- [ ] Al perder una vida se conservan las bocas ocupadas; al perder la tercera termina la partida.

**Controles táctiles**

- [ ] En un dispositivo táctil, la pantalla de inicio muestra las instrucciones táctiles y no aparece "ESTE JUEGO REQUIERE TECLADO".
- [ ] La cruceta permite saltar en las cuatro direcciones, en vertical y en horizontal.
- [ ] Un control pulsado al pausar no produce un salto al reanudar.
- [ ] Girar el dispositivo durante la partida la pausa sin perder el progreso.

**Ranking**

- [ ] `games` tiene la fila `frogger` con `max_score` 100000.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `frogger`.
- [ ] Como invitado, la marca queda en `av:v1:scores:frogger` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/frogger` y en `/salon-de-la-fama?juego=frogger`.
- [ ] Una puntuación mayor que 100000 es rechazada por la base.

**Plataforma**

- [ ] `/games` muestra Frogger con JUGAR y sin PRÓXIMAMENTE, y el filtro Arcade.
- [ ] Asteroids, Tetris, Arkanoid y Snake se siguen jugando y guardando igual que antes.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

**Cambios respecto de la versión anterior**

- **Sí:** motor en `games/frogger/` registrado en `GAME_LOADERS`, en vez de un componente React y una página propios. Es el contrato de la plataforma; `Player` ya aporta HUD, pausa y fin de partida.
- **Sí:** fila en `games` con `id`, `title` y `max_score`. Las demás columnas de la versión anterior no existen; esos textos van en `lib/games.ts`.
- **Sí:** guardado con el flujo actual: Supabase con sesión y localStorage como invitado. `scores` exige un usuario y RLS está activo.
- **No:** HUD doble. El canvas solo muestra la barra de tiempo, que el HUD de la plataforma no tiene.
- **Sí:** controles táctiles. Los tienen todos los juegos actuales.
- **Sí:** tablero de 640×560 con las metas en la fila 0 y el río en las filas 1 a 6. La versión anterior daba dos medidas y dos numeraciones; esta es la de su plan.
- **Sí:** barra de tiempo encima del tablero. En la fila 0 taparía las metas.
- **Sí:** velocidades en px/s, equivalentes a los rangos anteriores a 60 Hz: 90 a 240 en la carretera y 60 a 180 en el río. La fórmula anterior sumaba píxeles a columnas.

**Reglas**

- **Sí:** 10 puntos por fila una vez por ronda, como en la versión anterior. Evita sumar puntos perdiendo vidas a propósito.
- **Sí:** aumento lineal del 15 % por nivel y sin tope. La dificultad siempre crece y la partida siempre termina.
- **No:** choques durante el salto. Dura 120 ms y simplifica las reglas.
- **Sí:** `max_score` de 100.000, según la cuenta de "Base de datos".
- **No:** sonido ni imágenes. No hay assets con licencia en el repo.
- **Supuesto:** tiempo por rana y no por ronda completa. La versión anterior decía "de ronda", pero 15 s no alcanzan para cinco cruces.
- **Supuesto:** el tiempo baja 0,5 s por nivel, hasta 8 s. La versión anterior no daba el valor.
- **Supuesto:** posición de las bocas, distribución de los carriles y velocidad de cada uno. Se eligieron para esta spec; no copian el original.
- **Supuesto:** aviso de 0,5 s antes de sumergirse y duración de las pausas.
- **Supuesto:** categoría nueva "Arcade", icono y color `#00ff88`. La versión anterior pedía "lime", muy parecido al de Space Invaders.

## Riesgos

| Riesgo                                                                | Mitigación                                                                                            |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| "Frogger" es una marca de Konami                                      | Mismo criterio que los demás nombres comerciales (SPEC 01). Confirmar los derechos antes de publicar. |
| La dificultad del nivel 1 no se probó: los carriles son un supuesto   | Todos los valores están en `lanes.ts` y `constants.ts`. Ajustarlos antes de guardar marcas reales.    |
| Una etapa futura cambia puntos: las marcas dejan de ser comparables   | Revisar `max_score` y el ranking en esa spec.                                                         |
| Se registra el juego sin su fila en `games`                           | La migración va antes del registro y el plan se detiene sin confirmación.                             |
| La migración se aplica directo al proyecto remoto                     | Solo inserta una fila y requiere confirmación del usuario.                                            |
| Un usuario envía una puntuación falsa pero plausible desde la consola | Aceptado en la SPEC 06.                                                                               |
| La escala de puntos difiere de la de otros juegos en `top_players`    | Aceptado; ponderar los juegos sería otra spec.                                                        |

## Qué **no** entra en esta spec

- Mosca, cocodrilos y otros eventos del original.
- Partículas y animaciones de muerte elaboradas.
- Skins.
- Sonido.
- Gamepad.
- Verificación de partidas en el servidor.
- Ponderación de puntos entre juegos.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
