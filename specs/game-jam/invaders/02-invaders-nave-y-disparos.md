# SPEC invaders/02 — Space Invaders: nave misteriosa, vida extra y disparos del original

> **Estado:** Draft
> **Depende de:** SPEC invaders/01
> **Fecha:** 2026-12-29
> **Objetivo:** Completar Space Invaders con la nave misteriosa, la vida extra y los tres tipos de disparo enemigo, que premian a quien conoce sus patrones.

## Por qué existe esta spec

`SPEC invaders/01` deja una partida completa, pero sin lo que distingue a un buen jugador en el arcade: contar disparos para cazar la nave con su valor máximo y reconocer desde qué columnas disparan los invasores. Esta spec lo agrega sobre el mismo motor.

## Alcance

**Dentro:**

- Nave misteriosa que cruza la parte superior, con puntos según la cantidad de disparos hechos.
- Una vida extra al llegar a 1.500 puntos.
- Tres tipos de disparo enemigo: giratorio, émbolo y zigzag, cada uno con su dibujo.
- Secuencias fijas de columnas para el émbolo y el zigzag.
- Disparos enemigos más rápidos cuando quedan 8 invasores o menos.
- Sin émbolo cuando queda 1 invasor y sin zigzag nuevo mientras hay una nave.

**Fuera de alcance, cubierto por `SPEC invaders/03`:**

- Sonido.

**Fuera de alcance, no previsto:**

- Skins, dos jugadores y pantalla de demostración.
- Gamepad.
- Verificación de partidas en el servidor.
- Tests automatizados.

## Modelo de datos

### Base de datos

Sin cambios: no hay migración. El `max_score` de 1000000 ya cuenta las naves: 40 oleadas excepcionales, con 12 naves de 300 cada una, suman 183.600 puntos.

### Archivos

```
games/
  invaders/
    saucer.ts         nuevo: aparición, movimiento y puntos de la nave
    constants.ts      valores nuevos
    sprites.ts        nave, su explosión y dos disparos
    shots.ts          secuencias, velocidad y restricciones
    engine.ts         contador de disparos, vida extra y choque con la nave
    draw.ts           nave, puntos ganados y tipos de disparo
```

`games/invaders/index.ts` no cambia.

### Contrato

Sin cambios en `games/types.ts` ni en `initialHud`. VIDAS puede llegar a 4.

### Reglas que cambian

| Regla                         | En `invaders/01`     | En esta etapa                   |
| ----------------------------- | -------------------- | ------------------------------- |
| Columna de la ranura B        | Al azar              | Secuencia del émbolo            |
| Columna de la ranura C        | Al azar              | Secuencia del zigzag            |
| Dibujo de los disparos        | El mismo en las tres | Uno por ranura                  |
| Avance del disparo enemigo    | 4 po por turno       | 4 po; 5 con 8 invasores o menos |
| Ranura B con 1 invasor        | Dispara              | No dispara                      |
| Ranura C con la nave          | No existe la nave    | No dispara disparos nuevos      |
| Vidas                         | 3, sin vidas extra   | 3, más una a los 1.500 puntos   |
| Nave misteriosa               | No existe            | Cada 25,6 s                     |
| Disparo propio: primer choque | Contra invasores     | Contra la nave                  |

Lo demás sigue como en `invaders/01`: medidas, formación, cañón, recarga, escudos, vidas, oleadas y factor enemigo.

### Disparos enemigos

| Ranura | Tipo      | Columna                             |
| ------ | --------- | ----------------------------------- |
| A      | Giratorio | La más cercana al cañón, como antes |
| B      | Émbolo    | Secuencia de 16 valores             |
| C      | Zigzag    | Secuencia de 15 valores             |

Las columnas van de 1 (izquierda) a 11 (derecha):

```
Émbolo: 1, 7, 1, 1, 1, 4, 11, 1, 6, 3, 1, 1, 11, 9, 2, 8
Zigzag: 11, 1, 6, 3, 1, 1, 11, 9, 2, 8, 2, 11, 4, 7, 10
```

- Cada secuencia avanza un valor cuando su ranura puede disparar, y vuelve al principio al terminar.
- Si la columna no tiene invasores o el tirador está demasiado bajo, no hay disparo y el valor se consume.
- Las secuencias siguen entre vidas y oleadas; vuelven al principio en cada partida.
- Con 8 invasores o menos, los tres avanzan 5 po por turno, incluidos los que ya están en vuelo.

Dibujos de 3×7 po, con dos cuadros que alternan en cada paso. El zigzag es el disparo de `invaders/01`:

```
Giratorio 1   Giratorio 2   Émbolo 1   Émbolo 2
.#.           .#.           .#.        .#.
.#.           ##.           .#.        .#.
.#.           .##           .#.        .#.
.#.           .#.           .#.        ###
.#.           ##.           .#.        .#.
.#.           .##           ###        .#.
.#.           .#.           .#.        .#.
```

### Nave misteriosa

| Regla             | Valor                                                                                |
| ----------------- | ------------------------------------------------------------------------------------ |
| Temporizador      | 1.536 ticks (25,6 s) de partida normal; vuelve a 0 al salir la nave y en cada oleada |
| Condición         | 8 invasores vivos o más; si hay menos, el temporizador vuelve a 0 sin nave           |
| Con un zigzag     | Espera a que la ranura C quede libre                                                 |
| Tamaño y altura   | 16×7 po, en `v` = 2                                                                  |
| Sentido           | Con disparos hechos par, entra por `u = 0`; impar, por `u = 208`                     |
| Velocidad         | 2 po cada 3 ticks (40 po/s); cruza en 5,2 s                                          |
| Salida            | Desaparece al llegar al otro extremo                                                 |
| Impacto           | El rectángulo del disparo propio toca el de la nave; el disparo desaparece           |
| Tras el impacto   | 16 ticks de explosión y 60 ticks con los puntos en su lugar; el juego sigue          |
| Cañón destruido   | La nave se detiene con todo lo demás y después sigue                                 |
| Oleada completada | Desaparece sin dar puntos                                                            |

Tras acertar, se puede volver a disparar cuando termina la explosión, a los 16 ticks.

El temporizador y la nave usan ticks normales: el factor enemigo no los acelera. El temporizador sigue corriendo mientras hay una nave y no se reinicia al perder una vida. La ranura C vuelve a poder disparar cuando desaparece el número de puntos.

**Disparos hechos.** Cuenta los disparos propios que salieron en la oleada, incluido el que acierta. Vuelve a 0 en cada oleada y en cada partida, no al perder una vida.

### Vida extra

Una sola por partida, cuando la puntuación llega a 1.500 o los pasa. Se suma en el mismo tick y se ve en el HUD.

### Puntuación

Se agrega a la tabla de `invaders/01`. Los puntos de la nave dependen del resto de dividir los disparos hechos por 15:

| Resto  | 0   | 1   | 2   | 3   | 4   | 5   | 6   | 7   |
| ------ | --- | --- | --- | --- | --- | --- | --- | --- |
| Puntos | 100 | 50  | 50  | 100 | 150 | 100 | 100 | 50  |

| Resto  | 8       | 9   | 10  | 11  | 12  | 13  | 14  |
| ------ | ------- | --- | --- | --- | --- | --- | --- |
| Puntos | **300** | 100 | 100 | 100 | 50  | 150 | 100 |

Así, el disparo 8, el 23, el 38 y cada 15 después valen 300.

### Controles

Sin cambios.

### Controles táctiles

Sin cambios: no hay acciones nuevas.

### Colores

Se agregan a `games/invaders/constants.ts`:

| Elemento                    | Color     | Origen                         |
| --------------------------- | --------- | ------------------------------ |
| Nave, su explosión y puntos | `#ff3b5c` | Rojo de la franja del original |

Los tres disparos usan `#f5ff00`.

### Dibujos de la nave

```
Nave (16×7)        Explosión (16×8)
.....######.....   ..#..#....#..#..
...##########...   #..#...##...#..#
..############..   .....######.....
.##.##.##.##.##.   ...##.#..#.##...
################   ..#..######..#..
..###..##..###..   #...#......#...#
...#........#...   ...#...##...#...
                   .#..#......#..#.
```

Los puntos ganados van en negrita de 14 px monospace, centrados donde estaba la nave.

### Convenciones

Las de `invaders/01`.

## Plan de implementación

Cada paso deja el juego funcional.

1. Repasar `games/invaders/` y `SPEC invaders/01`.
2. Agregar a `games/invaders/constants.ts` las secuencias, la tabla de puntos y los valores de la nave, y a `games/invaders/sprites.ts` los dibujos nuevos.
3. En `games/invaders/shots.ts` y `games/invaders/draw.ts`: secuencias de B y C, dibujo por ranura, avance de 5 po y bloqueo del émbolo con 1 invasor.
4. En `games/invaders/engine.ts`, agregar la vida extra. Se reinicia en `start`.
5. Crear `games/invaders/saucer.ts` con temporizador, movimiento, impacto y función de puntos.
6. En `games/invaders/engine.ts` y `games/invaders/draw.ts`, integrar la nave: contador de disparos, choque antes que los invasores, bloqueo de la ranura C y dibujo.
7. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil.

## Criterios de aceptación

Los estados difíciles de alcanzar se comprueban con un estado preparado temporalmente, que no queda en el código.

**Nave misteriosa**

- [ ] La primera nave de una oleada aparece a los 25,6 s de partida normal o, si hay un zigzag en vuelo, cuando este desaparece.
- [ ] Con 7 invasores o menos no aparece.
- [ ] Cruza en 5,2 s y entra por la izquierda con disparos pares y por la derecha con impares.
- [ ] La función de puntos devuelve 50 para 1 y 22 disparos, 300 para 8, 23 y 38, y 100 para 15 y 18.
- [ ] Acertarla suma los puntos, muestra la explosión y el número, y la formación no se detiene.
- [ ] El contador vuelve a 0 en cada oleada y se conserva al perder una vida.
- [ ] Mientras hay una nave no sale ningún zigzag nuevo.

**Vida extra**

- [ ] Al llegar a 1.500 puntos el HUD suma una vida, una sola vez por partida.
- [ ] JUGAR DE NUEVO permite ganarla otra vez.

**Disparos**

- [ ] Los tres tipos se distinguen y coinciden con sus dibujos.
- [ ] Las secuencias del émbolo y del zigzag coinciden con las 16 y 15 columnas de esta spec.
- [ ] Con la columna de turno vacía, no sale disparo y el valor se consume.
- [ ] Con 8 invasores, los disparos avanzan a 100 po/s con el factor 1; con 9, a 80 po/s.
- [ ] Con 1 invasor no sale ningún émbolo nuevo.

**Regresión**

- [ ] Se cumplen los criterios de `SPEC invaders/01` con dos cambios: la partida termina al perder la última vida, que puede ser la cuarta, y los 990 puntos por oleada no incluyen las naves.
- [ ] Una partida se guarda y aparece en el ranking, con sesión y como invitado, con la misma puntuación del HUD.
- [ ] Pausar detiene la nave y su temporizador.
- [ ] No hay migraciones nuevas y `max_score` de `invaders` sigue en 1000000.
- [ ] Los demás juegos se siguen jugando igual que antes.
- [ ] No hay errores de consola, y `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** según las fuentes consultadas, secuencias de columnas del émbolo y del zigzag, disparo giratorio sobre el cañón, sin émbolo con 1 invasor, nave solo con 8 o más, 300 en el disparo 23 y cada 15, y vida extra a los 1.500, el ajuste por defecto de la máquina. Fuentes: https://shmups.wiki/library/Space_Invaders, https://computerarcheology.com/Arcade/SpaceInvaders/Code.html, https://ronjeffries.com/articles/020-invaders-50ff/i-69/ y https://github.com/mamedev/mame/blob/master/src/mame/midw8080/8080bw.cpp. Se leyeron solo resúmenes de búsqueda.
- **Sí:** el contador de disparos permite planear la nave. Es una rareza conocida del original y premia el conocimiento.
- **No:** reproducir el error por el que la tabla original tiene un valor que nunca se usa. Se define directamente la tabla de 15.
- **No:** vida extra configurable. La plataforma necesita las mismas reglas para todos.
- **No:** borrar las marcas de `invaders/01`. Es una decisión del usuario; ver Riesgos.
- **Supuesto:** los restos 9 a 14 de la tabla de puntos. La búsqueda confirmó los restos 0 a 8; los demás son de memoria.
- **Supuesto:** temporizador de 25,6 s, velocidad de la nave y sentido según la paridad. La fuente confirma que el sentido depende del contador, no cuál corresponde a cada lado.
- **Supuesto:** disparos a 5 po con 8 invasores o menos, y sin zigzag mientras hay nave. Valores recordados, sin confirmación suficiente.
- **Supuesto:** dibujos de la nave, su explosión y los disparos, escritos de memoria y reducidos a dos cuadros.
- **Supuesto:** con menos de 8 invasores esa aparición se pierde, y la nave desaparece sin puntos al completar la oleada.

## Riesgos

| Riesgo                                                                 | Mitigación                                                                                                         |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Las marcas de `invaders/01` no son comparables: sin nave ni vida extra | Implementar esta etapa antes de publicar. Si ya hay marcas, el usuario decide si las borra; esta spec no las toca. |
| Contar disparos deja la nave demasiado rentable                        | Es del original. Aparece como mucho cada 25,6 s, la formación termina invadiendo y el tope sigue holgado.          |
| La columna 5 queda fuera de las dos secuencias y es más segura         | Es del original. El giratorio sigue apuntando al cañón.                                                            |
| El temporizador de la nave depende de los cuadros por segundo          | Se mide en ticks fijos.                                                                                            |

## Qué **no** entra en esta spec

- Sonido: va en `SPEC invaders/03`.
- Skins, dos jugadores y pantalla de demostración.
- Gamepad.
- Verificación de partidas en el servidor.
- Tests automatizados.

Salvo lo de `invaders/03`, cada uno, si llega, va en su propia spec.
