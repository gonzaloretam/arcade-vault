# SPEC fuga-de-plasma/01 — Fuga de Plasma: juego jugable con ranking

> **Estado:** Draft
> **Depende de:** SPEC 05, SPEC 06, SPEC 07, SPEC 11
> **Fecha:** 2026-12-31
> **Objetivo:** Hacer jugable Fuga de Plasma en `/juegos/fuga-de-plasma/jugar`, un juego original de armar conductos contrarreloj con motor propio en TypeScript, controles táctiles y su ranking global.

## Por qué existe esta spec

La plataforma no tiene un juego de construcción contra el reloj. Fuga de Plasma toma las mecánicas genéricas del género de colocar tuberías (referencia: Pipe Mania / Pipe Dream, 1989) con nombre, ambientación, aspecto, valores y mapas propios.

**La idea.** El reactor de una estación orbital va a purgar plasma. El técnico de guardia arma el conducto pieza por pieza, en el orden en que las entrega la cola. Cuando termina la cuenta atrás, el plasma sale de la válvula. Si recorre el largo mínimo antes de escaparse, el sector queda sellado y empieza el siguiente, más rápido.

## Alcance

**Dentro:**

- Motor en `games/fuga-de-plasma/`, sin React ni dependencias nuevas.
- Cuadrícula de 10×8 con mamparos y una válvula de salida.
- 7 piezas: 2 rectas, 4 codos y 1 cruce.
- Cola visible de 5 piezas, repartida por bolsa mezclada.
- Colocación con cursor; reemplazo de piezas vacías con penalización y demora.
- Cuenta atrás y flujo del plasma, sección por sección.
- Largo mínimo (cuota) por sector; puntos extra por superarlo.
- Bonificación por cruzar dos veces una pieza de cruce.
- Turbo: acelera el plasma mientras se mantiene y duplica los puntos de tramo.
- 16 niveles sobre 8 sectores fijos; la partida termina al fallar la cuota o al sellar el nivel 16.
- Teclado, ratón y botonera táctil declarada en `touch`.
- Ficha en `lib/games.ts`, fila en la tabla `games` y registro en `games/registry.ts`.

**Fuera de alcance:**

- Cámaras de contención, conductos de un solo sentido y colector de salida: etapa 02.
- Niveles sin fin, doble cola, bordes conectados, niveles de bonificación y editor de sectores: no previstos.
- Skins: las propone el agente `skin-designer` al terminar.
- Sonido, música y partículas: no previstos.
- Gamepad, verificación de partidas en el servidor, tests automatizados y multijugador.

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`             | `title`        | `max_score` |
| ---------------- | -------------- | ----------- |
| `fuga-de-plasma` | Fuga de Plasma | 700000      |

El juego tiene 16 niveles, así que hay una cota. Supone lo imposible: en cada nivel, todas las celdas libres son cruces recorridos dos veces, con todos los tramos extra y con turbo.

| Sector        | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | Suma    |
| ------------- | --- | --- | --- | --- | --- | --- | --- | --- | ------- |
| Celdas libres | 79  | 75  | 71  | 71  | 65  | 71  | 69  | 59  | **560** |

Cada sector se juega dos veces: 1.120 celdas libres en los 16 niveles.

| Concepto                       | Cuenta          | Puntos      |
| ------------------------------ | --------------- | ----------- |
| Tramos (2 por celda, a 80 × 2) | 1.120 × 2 × 160 | 358.400     |
| Cruces completos               | 1.120 × 250     | 280.000     |
| Sectores sellados              | 16 × 600        | 9.600       |
| **Cota de esta etapa**         |                 | **648.000** |
| Colector de la etapa 02        | 14 × 800        | 11.200      |
| **Cota de todas las etapas**   |                 | **659.200** |

`max_score` 700000 cubre las dos etapas. Sellar los 16 niveles con la cuota justa, sin turbo ni cruces, da 20.480 puntos (272 tramos × 40 + 9.600).

### Archivos

```
games/
  fuga-de-plasma/
    index.ts          exporta el GameModule
    engine.ts         bucle, estado, entrada, reglas y fin de partida
    pieces.ts         piezas, aberturas y bolsa mezclada
    sectors.ts        los 8 mapas y su lectura
    draw.ts           dibujo de tablero, cola, plasma y cursor
    constants.ts      medidas, tiempos, tabla de niveles, puntos y colores
```

### Contrato

Sin cambios en `games/types.ts`. `initialHud` es `{ score: 0, level: 1 }`: no hay VIDAS.

En el HUD, NIVEL es el nivel en curso, de 1 a 16.

`games/fuga-de-plasma/index.ts` exporta `fugaDePlasma`, y el registro agrega:

```ts
"fuga-de-plasma": () =>
  import("@/games/fuga-de-plasma").then((m) => m.fugaDePlasma),
```

### Ficha del catálogo

`"fuga-de-plasma"` se agrega a `GameId`, y esta entrada, al final de `GAMES`:

| Campo      | Valor                                                                                                                                                                                                                                                           |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`       | `fuga-de-plasma`                                                                                                                                                                                                                                                |
| `title`    | Fuga de Plasma                                                                                                                                                                                                                                                  |
| `category` | Puzzle                                                                                                                                                                                                                                                          |
| `icon`     | ⚛️                                                                                                                                                                                                                                                              |
| `color`    | `#ff4de3`                                                                                                                                                                                                                                                       |
| `short`    | Arma el conducto antes de que llegue el plasma.                                                                                                                                                                                                                 |
| `long`     | Eres el técnico de guardia de una estación orbital. Coloca las piezas de la cola para guiar el plasma del reactor y alcanza el largo mínimo de cada sector antes de que se escape. Usa las flechas, WASD, el ratón o la cruceta táctil, y acelera con el turbo. |

La categoría ya existe. El filtro de `/games`, el contador de la portada, el Salón de la Fama y las rutas estáticas se derivan de `GAMES` y `GAME_LOADERS`: no se tocan. No hay escena en `components/previews/`.

### Medidas

| Elemento                | Valor                                               |
| ----------------------- | --------------------------------------------------- |
| Área lógica             | 800×600                                             |
| Celda                   | 64 px                                               |
| Cuadrícula              | 10 columnas × 8 filas: 640×512 px                   |
| Origen de la cuadrícula | (144, 64); termina en (784, 576)                    |
| Barra superior          | (144, 24), 640×16 px                                |
| Panel izquierdo         | Entre x = 16 y 128, centrado en x = 72              |
| Rótulo "COLA"           | Centro en (72, 32)                                  |
| Casillas de la cola     | 5 de 64×64, en x = 40 e y = 48, 136, 208, 280 y 352 |
| Rótulo "TRAMOS"         | Centro en (72, 456)                                 |
| Valor `tramos/cuota`    | Centro en (72, 488)                                 |
| Aviso "TURBO ×2"        | Centro en (72, 540), solo con el turbo activo       |

La casilla de y = 48 es la pieza que se va a colocar. Las otras cuatro bajan en orden de salida.

Las celdas se indican como (columna, fila), desde 0.

### Piezas

| Pieza | Aberturas     | Dibujo dentro de la celda de 64×64                        |
| ----- | ------------- | --------------------------------------------------------- |
| `H`   | Oeste y este  | Recta horizontal por y = 32                               |
| `V`   | Norte y sur   | Recta vertical por x = 32                                 |
| `NE`  | Norte y este  | Cuarto de círculo de radio 32, centro en (64, 0)          |
| `SE`  | Sur y este    | Cuarto de círculo de radio 32, centro en (64, 64)         |
| `SW`  | Sur y oeste   | Cuarto de círculo de radio 32, centro en (0, 64)          |
| `NW`  | Norte y oeste | Cuarto de círculo de radio 32, centro en (0, 0)           |
| `+`   | Las cuatro    | Dos canales independientes; el horizontal pasa por encima |

Las piezas no se giran. La bolsa tiene 14 piezas, 2 de cada tipo, mezcladas con Fisher-Yates; al vaciarse se mezcla otra. Cada nivel empieza con una bolsa nueva y la cola llena.

### Sectores

El nivel `n` usa el sector `((n − 1) mod 8) + 1`. Cada mapa tiene 8 filas de 10 caracteres:

- `.` celda libre.
- `#` mamparo: no admite piezas.
- `>` `<` `^` `v` válvula, con su dirección de salida: no admite piezas.

```
1 Muelle        2 Bahía         3 Columnas      4 Partido
..........      ..........      ....v.....      ..........
..........      ..........      ..........      .>........
..........      ...#..#...      ..#....#..      ..........
..>.......      ..........      ..#....#..      ####..####
..........      ..........      ..#....#..      ..........
..........      ...#..#...      ..#....#..      ..........
..........      .......<..      ..........      ..........
..........      ..........      ..........      ..........

5 Anillo        6 Escalera      7 Rejilla       8 Núcleo
..........      ..........      ..........      ##......##
..........      >.........      .#..#..#..      #........#
..###.##..      ..##......      ..........      ....##....
..#....#..      ....##....      ...#..#..<      ...#.v#...
..#....#..      ......##..      ..........      ...#..#...
..##.###..      ........##      .#..#..#..      ..........
..........      ..........      ..........      #...##...#
....^.....      ..........      ...#..#...      ##......##
```

| Sector | Mamparos | Celdas libres | Válvula | Primera celda del conducto |
| ------ | -------- | ------------- | ------- | -------------------------- |
| 1      | 0        | 79            | (2, 3)  | (3, 3)                     |
| 2      | 4        | 75            | (7, 6)  | (6, 6)                     |
| 3      | 8        | 71            | (4, 0)  | (4, 1)                     |
| 4      | 8        | 71            | (1, 1)  | (2, 1)                     |
| 5      | 14       | 65            | (4, 7)  | (4, 6)                     |
| 6      | 8        | 71            | (0, 1)  | (1, 1)                     |
| 7      | 10       | 69            | (9, 3)  | (8, 3)                     |
| 8      | 20       | 59            | (5, 3)  | (5, 4)                     |

### Niveles

| Nivel | Sector | Cuenta atrás (s) | Segundos por tramo | Cuota |
| ----- | ------ | ---------------- | ------------------ | ----- |
| 1     | 1      | 15               | 2,4                | 8     |
| 2     | 2      | 14               | 2,2                | 10    |
| 3     | 3      | 14               | 2,0                | 11    |
| 4     | 4      | 13               | 1,9                | 12    |
| 5     | 5      | 13               | 1,8                | 13    |
| 6     | 6      | 12               | 1,7                | 14    |
| 7     | 7      | 12               | 1,6                | 15    |
| 8     | 8      | 11               | 1,5                | 16    |
| 9     | 1      | 11               | 1,4                | 18    |
| 10    | 2      | 10               | 1,3                | 19    |
| 11    | 3      | 10               | 1,2                | 20    |
| 12    | 4      | 9                | 1,1                | 21    |
| 13    | 5      | 9                | 1,0                | 22    |
| 14    | 6      | 8                | 0,95               | 23    |
| 15    | 7      | 8                | 0,9                | 24    |
| 16    | 8      | 7                | 0,85               | 26    |

### Reglas y constantes

| Regla                        | Valor                                               |
| ---------------------------- | --------------------------------------------------- |
| Cola visible                 | 5 piezas                                            |
| Bloqueo tras reemplazar      | 0,6 s sin poder colocar; el cursor sí se mueve      |
| Factor de turbo              | 6 sobre la cuenta atrás y el flujo                  |
| Repetición del cursor        | Primera a los 170 ms; luego cada 90 ms              |
| Cursor inicial de cada nivel | La primera celda del conducto                       |
| Pausa con el sector sellado  | 2 s                                                 |
| Espera al fallar             | 1,2 s con la escena atenuada, antes de `onGameOver` |

**Colocar.** Pone la primera pieza de la cola en la celda del cursor; la cola avanza y entra una nueva por abajo.

| Celda del cursor                        | Resultado                                                                     |
| --------------------------------------- | ----------------------------------------------------------------------------- |
| Libre                                   | Se coloca                                                                     |
| Con una pieza sin plasma                | La reemplaza, aunque sea igual: resta 20 puntos y bloquea la colocación 0,6 s |
| Con plasma, aunque sea en un solo canal | No pasa nada: no consume pieza ni resta puntos                                |
| Mamparo o válvula                       | No pasa nada                                                                  |

La puntuación nunca baja de 0.

**Flujo.** El nivel empieza en cuenta atrás. Al llegar a 0, el plasma llena el brazo de la válvula, desde el centro hasta el borde, en medio tramo. La válvula no cuenta como tramo ni suma puntos; al llenarse el brazo se aplica el paso 2 de la lista siguiente. Después, cada pieza se llena en un tramo, de la abertura de entrada a la de salida; un codo tarda lo mismo que una recta.

Al terminar de llenar un canal:

1. Se cuenta el tramo y se suman sus puntos.
2. Se mira la celda vecina en la dirección de salida. El plasma sigue si está dentro de la cuadrícula y tiene una pieza con una abertura hacia la celda actual y ese canal vacío.
3. Si no, hay fuga y el nivel termina.

El sobrante de tiempo pasa al tramo siguiente. Una pieza queda bloqueada desde que el plasma entra. El cruce se llena dos veces como máximo, una por canal, y cada una cuenta como un tramo. Cada canal se llena una sola vez, así que todo nivel termina.

**Fin del nivel.** En el momento de la fuga:

- Con `tramos ≥ cuota`, el sector queda **sellado**: se suman 600 puntos y aparece "SECTOR SELLADO" durante 2 s. Después empieza el nivel siguiente: sube el HUD, se vacía el tablero, los tramos vuelven a 0 y la puntuación se conserva. Tras el nivel 16, en vez de un nivel nuevo se llama a `onGameOver`.
- Con `tramos < cuota`, la partida termina.

**Turbo.** Está activo solo mientras se mantiene. Acelera el plasma, no el cursor ni el bloqueo por reemplazo. Al empezar un nivel está apagado, aunque la tecla o el botón sigan pulsados: hay que pulsar de nuevo.

**Orden de cada cuadro.** Primero se aplican en orden las pulsaciones pendientes, después avanzan el bloqueo y el plasma, y al final se dibuja y se emite el HUD. Una pieza colocada en el cuadro en que llega el plasma cuenta.

### Puntuación

| Evento                                       | Puntos |
| -------------------------------------------- | ------ |
| Tramo hasta completar la cuota               | 40     |
| Tramo extra, después de la cuota             | 80     |
| Tramo llenado entero con turbo               | × 2    |
| Segundo canal de un cruce (además del tramo) | 250    |
| Sector sellado                               | 600    |
| Reemplazar una pieza                         | −20    |

El tramo número `cuota` todavía vale 40. Un tramo es "entero con turbo" si el turbo estuvo activo en todos los cuadros desde que entró el plasma hasta que salió. El turbo no duplica las bonificaciones.

### Controles

| Entrada           | Acción                              |
| ----------------- | ----------------------------------- |
| `↑` `↓` `←` `→`   | Mover el cursor                     |
| `W` `A` `S` `D`   | Mover el cursor                     |
| `ESPACIO` `ENTER` | Colocar la pieza                    |
| `F` (mantener)    | Turbo                               |
| Ratón             | Mover el cursor a la celda apuntada |
| Clic principal    | Colocar en la celda apuntada        |
| `P`               | Pausar y reanudar                   |

- `P` es del reproductor; el motor no la escucha. `Escape` no hace nada.
- Las teclas se leen por `e.code`, incluido `NumpadEnter`. Se ignora `e.repeat`; la repetición del cursor es propia.
- El cursor no da la vuelta en los bordes y puede pasar sobre mamparos, piezas y la válvula.
- Con dos direcciones pulsadas manda la última; al soltarla sigue la otra, tras otros 170 ms.
- Ratón: `pointermove` y `pointerdown` en el canvas, solo en partida, con coordenadas escaladas por `getBoundingClientRect`. Fuera de la cuadrícula no hace nada. Se ignoran los eventos con `pointerType` igual a `touch` y los `pointermove` con `movementX` y `movementY` en 0. Los botones secundario y central no actúan.

`controls` del módulo:

| `keys`          | `action`                 |
| --------------- | ------------------------ |
| `↑ ↓ ← →`       | Mover el cursor (o WASD) |
| `ESPACIO ENTER` | Colocar la pieza         |
| `F`             | Turbo (mantener)         |
| `CLIC`          | Apuntar y colocar        |
| `P`             | Pausar y reanudar        |

### Controles táctiles

`type: "buttons"`:

| `slot`      | `action` | `text` | `label`                        | Al mantener                  |
| ----------- | -------- | ------ | ------------------------------ | ---------------------------- |
| `up`        | `up`     | ↑      | Mover el cursor arriba         | Repite, como la tecla        |
| `down`      | `down`   | ↓      | Mover el cursor abajo          | Repite, como la tecla        |
| `left`      | `left`   | ←      | Mover el cursor a la izquierda | Repite, como la tecla        |
| `right`     | `right`  | →      | Mover el cursor a la derecha   | Repite, como la tecla        |
| `primary`   | `place`  | PONER  | Colocar la pieza               | Una colocación por pulsación |
| `secondary` | `turbo`  | TURBO  | Acelerar el plasma (mantener)  | Activo hasta soltar          |

`hints` de la pantalla de inicio:

| Teclas    | Acción                                 |
| --------- | -------------------------------------- |
| `↑ ↓ ← →` | Mover el cursor                        |
| `PONER`   | Colocar la pieza                       |
| `TURBO`   | Mantener: plasma rápido y doble puntos |

Tocar el canvas no hace nada.

### Colores

Fijos en `constants.ts` porque el canvas no resuelve variables CSS:

| Elemento                                 | Color                             |
| ---------------------------------------- | --------------------------------- |
| Fondo                                    | `#000000`                         |
| Celda libre / líneas de cuadrícula       | `#0d0d18` / `#1d1d30`             |
| Marco de la cuadrícula                   | `#24505a`                         |
| Mamparo / franjas                        | `#2a2a40` / `#5a4a1a`             |
| Conducto: pared / interior               | `#6f8a99` / `#12121c`             |
| Plasma: exterior / núcleo                | `#ff4de3` / `#ffd6f8`             |
| Núcleo del plasma con turbo              | `#f5ff00`                         |
| Válvula                                  | `#f5ff00`                         |
| Cursor: libre / reemplazo / no permitido | `#00f5ff` / `#f5ff00` / `#ff006e` |
| Casilla actual / resto de la cola        | `#00f5ff` / `#24505a`             |
| Rótulos / valores                        | `#6f8a99` / `#d8f6ff`             |
| Barra: cuenta atrás / últimos 3 s        | `#00f5ff` / `#ff006e`             |
| Barra: cuota en curso / cumplida         | `#00ff88` / `#f5ff00`             |
| "SECTOR SELLADO"                         | `#00ff88`                         |

### Dibujo

Primitivas de canvas, sin imágenes. Brillo con un trazo ancho translúcido, sin `shadowBlur`.

- **Conducto.** Trazo de pared de 24 px y, encima, trazo interior de 16 px, hasta los bordes de la celda.
- **Plasma.** Trazo exterior de 10 px y núcleo de 4 px sobre el recorrido, hasta la fracción llenada. En un codo avanza por el arco.
- **Cruce.** Orden: paredes verticales, plasma vertical, paredes horizontales, plasma horizontal.
- **Válvula.** Círculo de radio 22 en el centro y un brazo de conducto hasta el borde de su salida.
- **Mamparo.** Cuadrado de 60×60 con tres franjas diagonales.
- **Cursor.** Contorno de 3 px del tamaño de la celda. Si se puede colocar, muestra la pieza actual con opacidad 0,35. Durante el bloqueo por reemplazo se dibuja con opacidad 0,4.
- **Barra superior.** En cuenta atrás, se vacía según el tiempo que queda. Con el plasma en marcha, se llena según `tramos / cuota`, con tope en 1.
- **Panel.** Rótulos en `bold 18px monospace` y valor de tramos en `bold 28px monospace`.
- **Sector sellado.** Texto en `bold 32px monospace`, sobre un rectángulo negro de 360×64 centrado en (464, 320).
- **Fuga sin cuota.** Círculo de plasma en el punto de fuga, de radio 8 a 48 px, que se desvanece en 1,2 s; el tablero se cubre con negro al 50 %. Sin texto.

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- `dt` se limita a 50 ms.
- El flujo usa un acumulador que conserva el resto entre tramos.
- Todo el estado vive dentro de `create`.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/`: `lazy-loading.md` y `preserving-ui-state.md`. Repasar `games/types.ts`, `games/asteroids/` y `games/turno-nocturno/`.
2. Agregar `fuga-de-plasma` a `GameId` y a `GAMES` en `lib/games.ts`. Aparece como PRÓXIMAMENTE, sin vista previa.
3. Crear `constants.ts`, `pieces.ts` y `sectors.ts`: medidas, tiempos, tabla de niveles, puntos, colores, aberturas, bolsa y los 8 mapas. Los módulos no guardan estado.
4. Crear `draw.ts` según "Dibujo".
5. Crear `engine.ts`:
   - Estados: cuenta atrás, flujo, sector sellado, fuga e inactivo.
   - Reglas: colocar, reemplazar, flujo, puntos, turbo, cuota y niveles, en el orden indicado.
   - Teclado: `keydown` y `keyup` en `window`, solo durante la partida, con `preventDefault` en las teclas del juego. Ignorar combinaciones con Ctrl, Alt o Meta, y ESPACIO y ENTER con el foco en un botón o enlace.
   - Ratón: según "Controles".
   - Cursor y colocación se encolan y se aplican en el cuadro siguiente, así un toque corto no se pierde.
   - `press` y `release` comparten la lógica del teclado. `press` se ignora sin una partida en curso, con el sector sellado, durante la fuga y con acciones desconocidas.
   - Al empezar cada nivel, vaciar las pulsaciones pendientes, las direcciones mantenidas, el turbo y el bloqueo.
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida.
   - `pause` detiene el bucle, quita los listeners y vacía teclas, turbo y cola de pulsaciones. `resume` reinicia la marca de tiempo.
   - `destroy` hace lo mismo que `pause`, descarta la partida y es idempotente.
6. Crear `index.ts` con el `GameModule`, incluido `touch`. Todavía sin registrar.
7. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('fuga-de-plasma', 'Fuga de Plasma', 700000);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_fuga_de_plasma`. Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/<versión>_add_fuga_de_plasma.sql`. No cambia el esquema: no se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila, guardar puntuaciones falla.

8. Registrar `fuga-de-plasma` en `games/registry.ts`. Catálogo, detalle, `/jugar`, ranking y Salón de la Fama se activan solos por `isPlayable`.
9. En `CLAUDE.md`, agregar Fuga de Plasma a la lista de jugables. Si existe `references/implemented-games.md`, agregar su fila y su sección.
10. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil en vertical y en horizontal.

## Criterios de aceptación

**Partida**

- [ ] `/juegos/fuga-de-plasma/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en 0 puntos y nivel 1, sin VIDAS.
- [ ] Las teclas del juego no desplazan la página.
- [ ] El canvas no muestra puntuación, vidas, nivel ni GAME OVER; sí la cola, los tramos y la cuota.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida, incluida la cuenta atrás.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Una tecla mantenida al pausar, incluida `F`, no sigue activa al reanudar.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida en el sector 1, con el HUD y el tablero reiniciados.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas funcionan con normalidad en las demás páginas.

**Cursor, cola y colocación**

- [ ] La cuadrícula tiene 10×8 celdas cuadradas y todo se ve dentro del canvas.
- [ ] El cursor empieza en la celda a la que apunta la válvula.
- [ ] Flechas y WASD mueven una celda; mantenidas, repiten tras 170 ms y luego cada 90 ms, sin salir de la cuadrícula.
- [ ] ESPACIO, ENTER y el clic colocan la primera pieza de la cola; la cola avanza y muestra siempre 5.
- [ ] Cada bolsa de 14 piezas contiene exactamente 2 de cada uno de los 7 tipos.
- [ ] Sobre un mamparo, la válvula o una pieza con plasma, colocar no cambia la cola ni los puntos, y el cursor se ve magenta.
- [ ] Reemplazar una pieza vacía resta 20 puntos, sin bajar de 0, y no deja colocar durante 0,6 s.
- [ ] El ratón lleva el cursor a la celda apuntada, también con el canvas reducido.
- [ ] Los 8 sectores coinciden con sus mapas y tienen 79, 75, 71, 71, 65, 71, 69 y 59 celdas libres.

**Plasma y niveles**

- [ ] En el nivel 1 sin colocar nada, el plasma sale a los 15 s, la fuga ocurre 1,2 s después y la partida termina.
- [ ] El plasma solo entra en una pieza con una abertura hacia él; en otro caso, o al salir de la cuadrícula, hay fuga.
- [ ] Un cruce se atraviesa en los dos sentidos por canales separados, y el segundo suma 250 puntos.
- [ ] Los tramos hasta la cuota valen 40 y los siguientes, 80.
- [ ] En el nivel 1, con 9 tramos sin turbo ni cruces ni reemplazos, la puntuación al sellar es 1.000 (8 × 40 + 80 + 600).
- [ ] Con la cuota cumplida, la fuga muestra "SECTOR SELLADO" 2 s y empieza el nivel siguiente.
- [ ] El nivel nuevo empieza con el tablero vacío y 0 tramos, y conserva la puntuación.
- [ ] Con la cuota sin cumplir, la escena se atenúa 1,2 s sin aceptar entrada y se abre el modal.
- [ ] Cuenta atrás, segundos por tramo y cuota de los 16 niveles coinciden con la tabla.
- [ ] Sellar el nivel 16 abre el modal. Se verifica con un estado preparado temporalmente, que no queda en el código.
- [ ] Mantener `F` multiplica por 6 la cuenta atrás y el flujo; al soltar vuelven a la velocidad normal.
- [ ] Un tramo llenado entero con turbo vale el doble; si el turbo se suelta a mitad, vale normal.
- [ ] Mantener `F` al cambiar de nivel no acelera el nivel nuevo hasta volver a pulsarla.

**Controles táctiles**

- [ ] En un dispositivo táctil, la pantalla de inicio muestra las instrucciones táctiles y no aparece "ESTE JUEGO REQUIERE TECLADO".
- [ ] La cruceta, PONER y TURBO permiten todas las acciones, en vertical y en horizontal.
- [ ] Se puede mantener TURBO y mover el cursor o colocar a la vez.
- [ ] Un control pulsado al pausar no sigue activo al reanudar.
- [ ] Tocar el canvas no mueve el cursor ni coloca piezas.
- [ ] Girar el dispositivo durante la partida la pausa sin perder el progreso.

**Ranking**

- [ ] `games` tiene la fila `fuga-de-plasma` con `max_score` 700000.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `fuga-de-plasma`.
- [ ] Como invitado, la marca queda en `av:v1:scores:fuga-de-plasma` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/fuga-de-plasma` y en `/salon-de-la-fama?juego=fuga-de-plasma`.
- [ ] Una puntuación mayor que 700000 es rechazada por la base.

**Plataforma**

- [ ] `/games` muestra Fuga de Plasma con JUGAR y sin PRÓXIMAMENTE, dentro del filtro Puzzle.
- [ ] Los juegos que ya tenían motor se siguen jugando y guardando igual que antes.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** juego original con las mecánicas genéricas del género. No se copian nombre, arte, mapas, música ni personajes de ningún juego.
- **Sí:** categoría Puzzle. Describe el juego y evita crear una categoría con un solo título.
- **Sí:** fallar la cuota termina la partida, sin vidas. Es la tensión propia del género; los primeros niveles dan margen.
- **Sí:** 16 niveles y final. Da una cota exacta para `max_score`; los puntos dependen del largo armado, así que terminar no implica empatar.
- **No:** girar piezas. El reto es usar lo que entrega la cola.
- **No:** penalizar las piezas que quedan sin plasma. Descartar piezas en celdas lejanas es parte de la estrategia.
- **No:** sonido ni imágenes. No son necesarios para jugar.
- **No:** controles táctiles posicionales. El contrato no los ofrece y la cruceta alcanza.
- **Supuesto:** nombre, ambientación, textos, icono y color. El magenta claro es el del plasma y no repite el de otra ficha del repo.
- **Supuesto:** cuadrícula de 10×8 y celdas de 64 px. Llena el alto y deja un panel para la cola.
- **Supuesto:** los 8 mapas y la tabla de niveles. Son propios y no se probaron.
- **Supuesto:** puntos (40, 80, 250, 600 y −20) y bloqueo de 0,6 s. Premian superar la cuota y usar cruces.
- **Supuesto:** bolsa de 14 en vez de azar puro. Reduce el peso de la suerte en el ranking.
- **Supuesto:** el turbo actúa mientras se mantiene y no queda fijado. Un toque accidental no arruina el sector.
- **Supuesto:** el ratón está permitido. Es el control habitual del género en ordenador; comparte ranking con teclado y táctil.
- **Supuesto:** `max_score` de 700.000, sobre una cota de 659.200 para las dos etapas.

## Riesgos

| Riesgo                                                                                                    | Mitigación                                                                        |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Cuotas y velocidades sin probar; los niveles finales pueden ser imposibles                                | Todo está en `constants.ts`. Probar y ajustar antes de publicar marcas reales.    |
| El ratón es más rápido que el cursor                                                                      | Aceptado. Si distorsiona el ranking, quitar sus listeners no cambia otras reglas. |
| La cola y los tramos se leen pequeños a 320 px                                                            | Tipografía de 18 y 28 px lógicos; la puntuación y el nivel están en el HUD.       |
| Otros juegos en ramas abiertas también agregan líneas a `lib/games.ts`, `games/registry.ts` y `CLAUDE.md` | Al integrar, conservar ambas entradas.                                            |
| Se registra el juego sin su fila en `games`                                                               | La migración va antes del registro y el plan se detiene sin confirmación.         |
| La migración se aplica directo al proyecto remoto                                                         | Solo inserta una fila y requiere confirmación del usuario.                        |
| Un usuario envía una puntuación falsa pero plausible                                                      | Aceptado en la SPEC 06. El tope es holgado frente a una partida real.             |

## Qué **no** entra en esta spec

- Cámaras, conductos de un solo sentido y colector de salida: etapa 02.
- Niveles sin fin, doble cola, bordes conectados y editor de sectores.
- Skins, sonido, música y partículas.
- Gamepad.
- Verificación de partidas en el servidor.
- Multijugador.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
