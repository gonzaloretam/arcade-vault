# SPEC turno-nocturno/01 — Turno Nocturno: juego jugable con ranking

> **Estado:** Implemented
> **Depende de:** SPEC 05, SPEC 06, SPEC 07, SPEC 11
> **Fecha:** 2026-12-29
> **Objetivo:** Hacer jugable Turno Nocturno en `/juegos/turno-nocturno/jugar`, un juego original con motor propio en TypeScript dibujado en canvas, controles táctiles y su ranking global.

## Por qué existe esta spec

La plataforma no tiene un juego de esquivar tráfico y medir el momento de cada paso. Turno Nocturno cubre ese hueco con un diseño propio: nombre, personaje, plantas, reglas y aspecto se crean para Arcade Vault.

**La idea.** Un robot repartidor trabaja de noche en un almacén automatizado. Recoge un paquete en la estantería, cruza la planta, lo entrega en el muelle encendido y **vuelve por el siguiente**. La batería se gasta todo el tiempo. Cuatro entregas completan el turno, y el siguiente ocurre en otra planta, más rápida.

## Alcance

**Dentro:**

- Motor en `games/turno-nocturno/`, sin React ni dependencias nuevas.
- Tablero de 18×13 celdas con cinco tipos de fila: estantería, piso, pasillo, foso y cinta.
- Tres plantas con disposición propia, que se repiten en ciclo.
- Pasos de una celda en cuatro direcciones, más lentos con paquete.
- Montacargas, carros y trenes de carga que destruyen al robot.
- Plataformas estables e intermitentes sobre el foso.
- Cintas que desplazan al robot sin dañarlo.
- Tres muelles por planta, con uno encendido por entrega.
- Batería con barra en el canvas y una estación de recarga por planta.
- 3 robots (vidas).
- Controles táctiles: botonera con cruceta, declarada en `touch`.
- Ficha en `lib/games.ts`, fila en la tabla `games` y registro en `games/registry.ts`.

**Fuera de alcance (para futuras specs):**

- Paquetes especiales, mejoras del robot y eventos de planta.
- Más plantas.
- Skins: las propone el agente `skin-designer` al terminar.
- Sonido, música y partículas.
- Gamepad.
- Verificación de partidas en el servidor.
- Tests automatizados.

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`             | `title`        | `max_score` |
| ---------------- | -------------- | ----------- |
| `turno-nocturno` | Turno Nocturno | 100000      |

Cota superior por turno:

| Concepto                | Cuenta  | Puntos    |
| ----------------------- | ------- | --------- |
| Entregas                | 4 × 100 | 400       |
| Batería al entregar     | 4 × 195 | 780       |
| Paquetes recogidos      | 3 × 20  | 60        |
| Turno completo          | 1 × 300 | 300       |
| **Total de un turno**   |         | **1.540** |
| **64 turnos perfectos** | × 64    | 98.560    |

La batería máxima es de 40 s y siempre se gasta algo antes de entregar: quedan como mucho 39 segundos enteros, 195 puntos. En el turno 64 el tráfico va a 7,3 veces la velocidad inicial, así que no se espera que una partida legítima llegue al tope.

### Archivos

```
games/
  turno-nocturno/
    index.ts          exporta el GameModule
    engine.ts         bucle, estado, entrada, reglas y fin de partida
    plants.ts         las tres plantas, posición de los objetos y ciclo de las plataformas
    draw.ts           dibujo de la planta, los objetos y el robot
    constants.ts      medidas, tiempos, puntos y colores
```

### Contrato

Sin cambios en `games/types.ts`. `initialHud` es `{ score: 0, lives: 3, level: 1 }`.

En el HUD, NIVEL es el turno en curso, sin tope. VIDAS incluye el robot en juego.

### Ficha del catálogo

`"turno-nocturno"` se agrega a `GameId`, y esta entrada, al final de `GAMES`:

| Campo      | Valor                                                                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`       | `turno-nocturno`                                                                                                                                                                                                               |
| `title`    | Turno Nocturno                                                                                                                                                                                                                 |
| `category` | Acción                                                                                                                                                                                                                         |
| `icon`     | 📦                                                                                                                                                                                                                             |
| `color`    | `#ff7a59`                                                                                                                                                                                                                      |
| `short`    | Entrega los paquetes antes de quedarte sin batería.                                                                                                                                                                            |
| `long`     | Eres el robot repartidor de un almacén que nunca duerme. Esquiva montacargas, cruza el foso sobre plataformas magnéticas, entrega en el muelle encendido y vuelve por otro paquete. Usa las flechas, WASD o la cruceta táctil. |

### Medidas

| Elemento            | Valor                                |
| ------------------- | ------------------------------------ |
| Área lógica         | 800×600                              |
| Celda               | 40 px                                |
| Tablero             | 18 columnas × 13 filas: 720×520 px   |
| Origen del tablero  | (40, 56)                             |
| Barra de batería    | (40, 24), 720×14 px                  |
| Inicio del robot    | Columna 8, fila 12, con paquete      |
| Cuerpo para choques | 26 px de ancho, centrado en su celda |

### Tipos de fila

| Tipo       | Efecto                                                                      |
| ---------- | --------------------------------------------------------------------------- |
| Muelles    | Fila 0. No se pisa: se entrega desde la fila 1                              |
| Piso       | Seguro. La fila 1 siempre es piso                                           |
| Pasillo    | Circulan vehículos que destruyen al robot                                   |
| Foso       | Solo se puede estar sobre una plataforma encendida, que transporta al robot |
| Cinta      | Segura. Desplaza al robot y se detiene contra el borde del tablero          |
| Estantería | Fila 12. Segura. Llegar sin paquete recoge uno                              |

### Plantas

El turno `n` usa la planta `(n − 1) mod 3`. Los vehículos y plataformas recorren un circuito de 24 columnas, del que se ven 18. "Inicios" son las columnas del circuito donde empieza cada objeto. Su borde izquierdo en el tablero, en columnas, es:

`((inicio + sentido × distancia recorrida) mod 24) − 4`

con el módulo siempre positivo y `sentido` −1 para `←` y 1 para `→`. Ningún objeto mide más de 4 columnas: entra y sale fuera de la vista. El dibujo se recorta al tablero.

Anchos: carro 1, montacargas 2 y tren 4. El de cada plataforma está en la tabla.

**Planta 0 — Recepción.** Muelles en las columnas 2–3, 8–9 y 14–15. Estación en la columna 4 de la fila 7.

| Fila | Tipo    | Objeto                     | Inicios          | Sentido | Velocidad base |
| ---- | ------- | -------------------------- | ---------------- | ------- | -------------- |
| 1    | Piso    |                            |                  |         |                |
| 2    | Pasillo | Montacargas                | 0, 8, 16         | ←       | 95 px/s        |
| 3    | Pasillo | Carro                      | 0, 5, 12, 17     | →       | 130 px/s       |
| 4    | Cinta   |                            |                  | →       | 50 px/s        |
| 5    | Foso    | Plataforma estable, 4      | 0, 8, 16         | ←       | 70 px/s        |
| 6    | Foso    | Plataforma intermitente, 3 | 0, 6, 12, 18     | →       | 85 px/s        |
| 7    | Piso    |                            |                  |         |                |
| 8    | Pasillo | Tren                       | 0, 12            | →       | 110 px/s       |
| 9    | Cinta   |                            |                  | ←       | 60 px/s        |
| 10   | Pasillo | Carro                      | 0, 4, 11, 15, 20 | ←       | 100 px/s       |
| 11   | Pasillo | Montacargas                | 0, 7, 15         | →       | 80 px/s        |

**Planta 1 — Cámara fría.** Muelles en las columnas 0–1, 6–7 y 15–16. Estación en la columna 13 de la fila 4.

| Fila | Tipo    | Objeto                     | Inicios      | Sentido | Velocidad base |
| ---- | ------- | -------------------------- | ------------ | ------- | -------------- |
| 1    | Piso    |                            |              |         |                |
| 2    | Foso    | Plataforma intermitente, 3 | 0, 6, 12, 18 | ←       | 75 px/s        |
| 3    | Foso    | Plataforma estable, 3      | 0, 7, 15     | →       | 95 px/s        |
| 4    | Piso    |                            |              |         |                |
| 5    | Pasillo | Carro                      | 0, 3, 12, 15 | →       | 170 px/s       |
| 6    | Cinta   |                            |              | ←       | 70 px/s        |
| 7    | Pasillo | Tren                       | 0, 13        | ←       | 120 px/s       |
| 8    | Piso    |                            |              |         |                |
| 9    | Foso    | Plataforma estable, 4      | 0, 9, 17     | →       | 60 px/s        |
| 10   | Pasillo | Montacargas                | 0, 6, 12, 18 | ←       | 90 px/s        |
| 11   | Cinta   |                            |              | →       | 45 px/s        |

**Planta 2 — Expedición.** Muelles en las columnas 4–5, 10–11 y 16–17. Estación en la columna 1 de la fila 6.

| Fila | Tipo    | Objeto                     | Inicios          | Sentido | Velocidad base |
| ---- | ------- | -------------------------- | ---------------- | ------- | -------------- |
| 1    | Piso    |                            |                  |         |                |
| 2    | Pasillo | Tren                       | 0, 9, 17         | →       | 90 px/s        |
| 3    | Foso    | Plataforma estable, 3      | 0, 6, 13, 18     | ←       | 110 px/s       |
| 4    | Cinta   |                            |                  | →       | 80 px/s        |
| 5    | Foso    | Plataforma intermitente, 4 | 0, 8, 16         | ←       | 65 px/s        |
| 6    | Piso    |                            |                  |         |                |
| 7    | Pasillo | Carro                      | 0, 2, 10, 12, 19 | ←       | 140 px/s       |
| 8    | Pasillo | Montacargas                | 0, 9, 16         | →       | 115 px/s       |
| 9    | Cinta   |                            |                  | ←       | 55 px/s        |
| 10   | Foso    | Plataforma estable, 4      | 0, 8, 16         | →       | 75 px/s        |
| 11   | Pasillo | Carro                      | 0, 6, 13, 18     | ←       | 125 px/s       |

### Reglas y constantes

| Regla                              | Valor                                                  |
| ---------------------------------- | ------------------------------------------------------ |
| Robots                             | 3                                                      |
| Entregas por turno                 | 4                                                      |
| Duración del paso                  | 140 ms con paquete, 100 ms sin él                      |
| Pasos en espera                    | 1; se guarda si se pulsa durante un paso               |
| Batería máxima                     | `max(24, 40 − 2 × (turno − 1))` segundos               |
| Recarga al entregar                | 15 s, sin superar el máximo                            |
| Recarga en la estación             | 10 s, sin superar el máximo; una vez por trayecto      |
| Velocidad de vehículos/plataformas | `velocidad base × (1 + 0,1 × (turno − 1))`, sin tope   |
| Velocidad de las cintas            | Fija en todos los turnos                               |
| Ciclo de una intermitente          | 3,2 s encendida y 1,2 s apagada                        |
| Aviso antes de apagarse            | Últimos 0,6 s encendida, parpadeando; todavía sostiene |
| Pausa al perder un robot           | 0,8 s con todo detenido                                |
| Pausa al completar el turno        | 1,2 s con todo detenido y los tres muelles parpadeando |
| Espera al terminar                 | 1,2 s con la escena atenuada, antes de `onGameOver`    |

En una fila intermitente con `k` plataformas, la plataforma `i` empieza su ciclo adelantada `i × 4,4 / k` segundos.

Un **trayecto** empieza al recibir un robot, al recoger y al entregar.

### Movimiento del robot

- Cada pulsación es un paso de una celda. Mantener la tecla no repite.
- Se ignora un paso hacia abajo desde la fila 12, o de lado si la columna de destino es menor que 0 o mayor que 17.
- Durante el paso no se evalúan choques ni foso, y la fila no arrastra al robot. Todo se resuelve al llegar.
- En foso y cinta el robot se mueve con su fila: la columna deja de ser entera y los pasos parten de esa posición.
- Al llegar a piso, pasillo o estantería, la columna se redondea a la más cercana, entre 0 y 17.
- **Arriba desde la fila 1** no mueve al robot. Si lleva paquete y su centro está en el muelle encendido, entrega; en otro caso, no pasa nada.

### Orden de cada subpaso

El centro del robot es su columna + 0,5.

1. Avanzan los objetos, los ciclos de las plataformas y el gasto de batería.
2. Si el robot está dando un paso, avanza. Si está quieto en foso o cinta, lo desplaza su fila; en la cinta, la columna se limita a 0–17.
3. Si está quieto, incluso si acaba de llegar, se evalúa su fila:
   - **Pasillo:** se destruye si sus 26 px de cuerpo se superponen con un vehículo.
   - **Foso:** se destruye si su centro no está sobre una plataforma encendida, o si sale del tablero (menor que 0 o mayor que 18).
   - **Estación:** si acaba de llegar a su celda y no la usó en este trayecto, recarga.
   - **Estantería:** si no lleva paquete, recoge uno.
4. Si sigue en pie y la batería llegó a 0, se pierde, aunque esté dando un paso.
5. Si está quieto y hay un paso en espera, empieza.

**Perder un robot.** Se resta en el momento. Tras la pausa, si quedan, sale otro del inicio con paquete y batería completa. Las entregas hechas y el muelle encendido se conservan. Con 0 robots se pasa a la espera final, sin la pausa de 0,8 s.

**Entregar.** Suma sus puntos con la batería previa a la recarga, y luego recarga. El robot queda en la fila 1 sin paquete y debe volver a la estantería. Se enciende otro muelle al azar, distinto del anterior, visible ya durante el regreso.

**Completar el turno.** Con la cuarta entrega se suman además los puntos de turno. Tras la pausa sube el nivel, se carga la planta siguiente con los objetos en su posición inicial, se enciende un muelle al azar y el robot sale con paquete y batería completa. Se conservan puntuación y robots.

### Puntuación

| Evento                       | Puntos                         |
| ---------------------------- | ------------------------------ |
| Entregar                     | 100                            |
| Batería restante al entregar | Segundos enteros restantes × 5 |
| Recoger un paquete al volver | 20                             |
| Completar el turno           | 300                            |

El paquete con el que sale un robot no suma.

### Controles

| Tecla           | Acción             |
| --------------- | ------------------ |
| `↑` `↓` `←` `→` | Mover              |
| `W` `A` `S` `D` | Mover              |
| `↑`             | Entregar en muelle |
| `P`             | Pausar y reanudar  |

`P` es del reproductor; el motor no la escucha. WASD se detecta por posición física (`e.code`).

### Controles táctiles

`type: "buttons"`:

| `slot`  | `action` | `text` | `label`                 | Al mantener |
| ------- | -------- | ------ | ----------------------- | ----------- |
| `up`    | `up`     | ↑      | Mover arriba o entregar | No repite   |
| `down`  | `down`   | ↓      | Mover hacia abajo       | No repite   |
| `left`  | `left`   | ←      | Mover a la izquierda    | No repite   |
| `right` | `right`  | →      | Mover a la derecha      | No repite   |

`hints` de la pantalla de inicio:

| Teclas    | Acción             |
| --------- | ------------------ |
| `↑ ↓ ← →` | Mover              |
| `↑`       | Entregar en muelle |

### Colores

Fijos en `constants.ts` porque el canvas no resuelve variables CSS:

| Elemento                       | Color                           |
| ------------------------------ | ------------------------------- |
| Fondo                          | `#000000`                       |
| Piso y estantería              | `#1b1b2e`                       |
| Pasillo / franjas de seguridad | `#12121c` / `#5a4a1a`           |
| Foso / rejilla del fondo       | `#05050c` / `#1d1740`           |
| Cinta / flechas                | `#23303a` / `#4a5a70`           |
| Muelle apagado / encendido     | `#2a2a40` / `#f5ff00`           |
| Robot: cuerpo / visor          | `#ff7a59` / `#d8f6ff`           |
| Robot: orugas                  | `#4a5a70`                       |
| Robot averiado                 | `#6f8a99`                       |
| Paquete / cinta de embalar     | `#c99a5b` / `#f5e6c8`           |
| Carro / montacargas / tren     | `#00f5ff`, `#ffd700`, `#ff006e` |
| Plataforma estable             | `#8b6bff`                       |
| Plataforma intermitente        | `#00ff88`                       |
| Estación disponible / usada    | `#00ff88` / `#4a5a70`           |
| Batería                        | `#00ff88`, `#f5ff00`, `#ff006e` |

### Dibujo

Vista cenital con primitivas de canvas, sin imágenes.

- **Robot.** Cuerpo cuadrado redondeado de 26×26 px entre dos orugas, con un visor horizontal hacia el último movimiento. El paquete, de 16×16 px, va encima. Empieza mirando hacia arriba. El paso se interpola de forma lineal.
- **Carro.** Base plana de 32×24 px con una luz delantera.
- **Montacargas.** Cuerpo de 26 px de alto con cabina y dos horquillas hacia su sentido.
- **Tren.** Un tractor y tres remolques de una celda con cajas, unidos por enganches.
- **Plataforma.** Placa de 32 px de alto con bobinas circulares. En el aviso alterna cada 0,1 s entre opacidad 1 y 0,4. Apagada, solo el contorno con opacidad 0,2.
- **Cinta.** Flechas que avanzan a su velocidad real.
- **Muelle.** Persiana de dos celdas. El encendido lleva marco amarillo y una flecha; no depende solo del color.
- **Estación.** Celda con un rayo.
- **Robot averiado.** Color apagado y visor partido, durante la pausa o la espera final.
- **Entregas del turno.** Cuatro cajas pequeñas a la derecha de la fila 12, llenas o en contorno.
- **Batería.** Se vacía hacia la izquierda: verde con más del 50 %, amarilla con más del 25 % y magenta con el resto.
- Brillo con un trazo ancho translúcido, sin `shadowBlur`.

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- `dt` se limita a 50 ms.
- Cada cuadro se divide en subpasos en los que ningún objeto avanza más de 8 px.
- Todo el estado vive dentro de `create`.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/` las guías de carga diferida y de conservación del estado de la interfaz. Repasar `games/types.ts`, `games/asteroids/` y `games/snake/`.
2. Agregar `turno-nocturno` a `GameId` y a `GAMES` en `lib/games.ts`. Aparece como PRÓXIMAMENTE, sin vista previa.
3. Crear `constants.ts` y `plants.ts`: medidas, tiempos, puntos, colores, fórmulas por turno, las tres plantas, la posición de los objetos y el ciclo de las plataformas. Los módulos no guardan estado.
4. Crear `draw.ts` según "Dibujo".
5. Crear `engine.ts`:
   - Estados: jugando, robot perdido, turno completo y final.
   - Reglas: subpasos en el orden indicado, pasos, foso, cintas, choques, entregas, batería, robots y turnos.
   - Teclado: `keydown` en `window`, solo durante la partida, con `preventDefault` en las teclas del juego. Ignorar `e.repeat` y las combinaciones con Ctrl, Alt o Meta.
   - `press` comparte la lógica del teclado y se ignora sin una partida en curso, con acciones desconocidas y durante las pausas del juego. `release` no hace nada.
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida, tras la espera final.
   - `pause` detiene el bucle, quita los listeners y borra el paso en espera. `resume` reinicia la marca de tiempo.
   - `destroy` hace lo mismo que `pause`, descarta la partida y es idempotente.
6. Crear `index.ts` con el `GameModule`, incluido `touch`. Todavía sin registrar.
7. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('turno-nocturno', 'Turno Nocturno', 100000);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_turno_nocturno`. Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/<versión>_add_turno_nocturno.sql`. No se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila no se pueden guardar puntuaciones.

8. Registrar `turno-nocturno` en `games/registry.ts`.
9. En `CLAUDE.md`, agregar Turno Nocturno a la lista de jugables.
10. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil en vertical y en horizontal.

## Criterios de aceptación

**Partida**

- [ ] `/juegos/turno-nocturno/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en 0 puntos, 3 vidas y nivel 1.
- [ ] Las teclas del juego no desplazan la página.
- [ ] El canvas no muestra puntuación, vidas, nivel ni GAME OVER; sí la batería y las entregas del turno.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida, incluidas la batería y las plataformas.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Un paso en espera al pausar no se ejecuta al reanudar.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida en la planta Recepción, con el HUD reiniciado.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas funcionan con normalidad en las demás páginas.

**Robot y planta**

- [ ] Se distinguen estantería, piso, pasillo, foso, cinta y muelles.
- [ ] Las flechas y WASD mueven una celda por pulsación; mantener la tecla no repite.
- [ ] El paso dura 140 ms con paquete y 100 ms sin él.
- [ ] Una pulsación durante un paso se ejecuta al llegar; una segunda se ignora.
- [ ] El robot no puede salir del tablero dando pasos.
- [ ] Las tres plantas coinciden con sus tablas y se suceden en ciclo.
- [ ] Los objetos entran y salen sin aparecer ni desaparecer a la vista.

**Peligros**

- [ ] El contacto con un vehículo quita un robot.
- [ ] Las plataformas encendidas transportan al robot; el foso sin plataforma quita un robot.
- [ ] Las intermitentes parpadean 0,6 s, se apagan 1,2 s y vuelven; si el robot sigue encima al apagarse, se pierde.
- [ ] Ser arrastrado por una plataforma fuera del tablero quita un robot.
- [ ] La cinta desplaza al robot y lo detiene en el borde sin dañarlo.

**Entregas, batería y turnos**

- [ ] Solo el muelle encendido acepta el paquete; intentarlo en otro sitio no hace nada.
- [ ] Entregar suma 100 más 5 por segundo entero de batería, recarga 15 s y enciende otro muelle.
- [ ] Sin paquete no se puede entregar; volver a la estantería recoge otro y suma 20.
- [ ] La estación recarga 10 s una sola vez por trayecto.
- [ ] Agotar la batería quita un robot.
- [ ] La cuarta entrega suma además 300, cambia de planta y sube el nivel, con los mismos robots.
- [ ] En el turno 2 el tráfico va un 10 % más rápido que su velocidad base y la batería máxima es de 38 s.
- [ ] Al perder un robot se conservan las entregas; al perder el tercero termina la partida.

**Controles táctiles**

- [ ] En un dispositivo táctil, la pantalla de inicio muestra las instrucciones táctiles y no aparece "ESTE JUEGO REQUIERE TECLADO".
- [ ] La cruceta mueve en las cuatro direcciones y entrega, en vertical y en horizontal.
- [ ] Un control pulsado al pausar no produce un paso al reanudar.
- [ ] Girar el dispositivo durante la partida la pausa sin perder el progreso.

**Ranking**

- [ ] `games` tiene la fila `turno-nocturno` con `max_score` 100000.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `turno-nocturno`.
- [ ] Como invitado, la marca queda en `av:v1:scores:turno-nocturno` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/turno-nocturno` y en `/salon-de-la-fama?juego=turno-nocturno`.
- [ ] Una puntuación mayor que 100000 es rechazada por la base.

**Plataforma**

- [ ] `/games` muestra Turno Nocturno con JUGAR y sin PRÓXIMAMENTE, dentro del filtro Acción.
- [ ] Asteroids, Tetris, Arkanoid y Snake se siguen jugando y guardando igual que antes.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** juego original en vez de recrear uno comercial. Nombre, personaje, plantas, reglas y aspecto son propios.
- **Sí:** viaje de ida y vuelta. Es el centro del juego: cada planta se cruza en los dos sentidos y el regreso, sin paquete, es más ágil.
- **Sí:** un único muelle encendido. Obliga a planear la ruta en vez de repetir el mismo cruce.
- **Sí:** batería compartida entre trayectos, con recargas. Premia el ritmo sostenido y da sentido a desviarse a la estación.
- **Sí:** tres plantas distintas. La variedad no depende solo de la velocidad.
- **Sí:** fallar un muelle no castiga. El peligro está en la planta, no en apuntar.
- **No:** choques durante el paso. Dura 140 ms como máximo y simplifica las reglas.
- **No:** aceleración de las cintas. A velocidad alta anularían los pasos del robot.
- **No:** sonido ni imágenes. Quedan para otra spec.
- **Supuesto:** nombre, textos, color e icono de la ficha.
- **Supuesto:** disposición y velocidades de las plantas, valores de batería y puntos. No se probaron.

## Riesgos

| Riesgo                                                              | Mitigación                                                                          |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| La dificultad del turno 1 no se probó                               | Todo está en `plants.ts` y `constants.ts`. Ajustar antes de guardar marcas reales.  |
| Las reglas de entrega no se entienden al empezar                    | Muelle con marco y flecha, paquete visible sobre el robot y controles en el inicio. |
| Una etapa futura cambia puntos: las marcas dejan de ser comparables | Revisar `max_score` y el ranking en esa spec.                                       |
| La migración se aplica directo al proyecto remoto                   | Solo inserta una fila, va antes del registro y requiere confirmación.               |
| Un usuario envía una puntuación falsa pero plausible                | Aceptado en la SPEC 06.                                                             |

## Qué **no** entra en esta spec

- Paquetes especiales, mejoras del robot y eventos de planta.
- Más plantas.
- Skins, sonido, música y partículas.
- Gamepad.
- Verificación de partidas en el servidor.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
