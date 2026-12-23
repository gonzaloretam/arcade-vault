# SPEC pacman/02 — Pac-Man: frutas, vida extra y fantasmas fieles al original

> **Estado:** Draft
> **Depende de:** SPEC pacman/01
> **Fecha:** 2026-12-23
> **Objetivo:** Completar Pac-Man con las frutas, la vida extra y las reglas del original que dan ventaja a quien conoce el laberinto.

## Por qué existe esta spec

`SPEC pacman/01` deja una partida completa, pero sin parte de lo que distingue a un buen jugador en el arcade. Faltan las frutas, que premian arriesgarse, y las reglas que se aprovechan con estrategia: escapar por el túnel, ganar distancia en las curvas o cuidarse de Blinky al final del nivel. Esta spec las agrega sobre el mismo motor.

## Alcance

**Dentro:**

- Dos frutas por nivel, de 100 a 5.000 puntos según el nivel.
- Dibujo propio de los 8 tipos de fruta y panel lateral con las de los últimos 7 niveles.
- Una vida extra al llegar a 10.000 puntos.
- Fantasmas lentos en el túnel.
- Blinky más rápido y siempre en persecución cuando quedan pocos puntos.
- Salida de la casa según los puntos comidos, con un límite de tiempo sin comer.
- Cuatro cruces donde los fantasmas no pueden subir.
- Pausa mínima de Pac-Man al comer.
- Giros anticipados: Pac-Man recorta las curvas y los fantasmas no.

**Fuera de alcance, no previsto:**

- Controles táctiles y gamepad.
- Sonido.
- Verificación de partidas en el servidor.
- Tests automatizados.
- Escenas entre niveles, otros laberintos y dos jugadores.

## Modelo de datos

### Base de datos

Sin cambios: no hay migración. El `max_score` de 1000000 ya cuenta las frutas. Con ellas, completar `n` niveles perfectos, con `n ≥ 18`, suma `12.600n + 113.600`: 995.600 puntos en 70 niveles. La vida extra no suma puntos.

### Archivos

```
games/
  pacman/
    fruits.ts         nuevo: tipos, puntos, niveles y dibujos de las frutas
    constants.ts      valores nuevos
    maze.ts           zonas del túnel y cruces sin subida
    ghosts.ts         casa, Blinky acelerado, túnel y cruces
    engine.ts         frutas, vida extra, pausas y giros anticipados
    draw.ts           fruta, puntos ganados y panel lateral
```

`games/pacman/index.ts` no cambia.

### Contrato

Sin cambios en `games/types.ts` ni en `initialHud`. VIDAS puede llegar a 4.

### Reglas que cambian

| Regla                         | En `pacman/01`             | En esta etapa                                       |
| ----------------------------- | -------------------------- | --------------------------------------------------- |
| Salida de Pinky, Inky y Clyde | A los 0, 4 y 8 s           | Según los puntos comidos o el tiempo sin comer      |
| Velocidad en el túnel         | La normal del fantasma     | 40, 45 o 50 % según el nivel                        |
| Velocidad de Blinky           | La de los demás            | Mayor cuando quedan pocos puntos, en dos escalones  |
| Blinky en dispersión          | Va a su esquina            | Con cualquiera de los escalones, persigue a Pac-Man |
| Subir en los cruces marcados  | Permitido                  | Prohibido para los fantasmas normales               |
| Pac-Man al comer              | No se detiene              | Se detiene 1/60 s por punto y 3/60 s por píldora    |
| Giro de 90° de Pac-Man        | En el centro de la casilla | Desde 7 px antes hasta 7 px después del centro      |
| Vidas                         | 3, sin vidas extra         | 3, más una a los 10.000 puntos                      |
| Fruta                         | No existe                  | Dos por nivel                                       |

Lo demás sigue como en `pacman/01`: mapa, medidas, velocidades base, fases, susto, objetivos y contactos.

### Frutas

| Regla        | Valor                                                                                  |
| ------------ | -------------------------------------------------------------------------------------- |
| Aparición    | Al comer el elemento número 70 y el número 170 del nivel; las píldoras también cuentan |
| Posición     | (252, 315), debajo de la casa, relativa al origen del laberinto                        |
| Duración     | Al azar entre 9 y 10 s; se detiene en las pausas                                       |
| Se come      | Con el centro de Pac-Man a menos de 12 px                                              |
| Al comerla   | Se ven los puntos en su lugar durante 1 s; el juego no se detiene                      |
| Vida perdida | La fruta desaparece y no vuelve; la cuenta de comidos se conserva                      |
| Nivel nuevo  | La fruta desaparece y la cuenta vuelve a 0                                             |

La fruta no afecta a los fantasmas ni cuenta para completar el nivel.

| Niveles  | Fruta   | Puntos |
| -------- | ------- | ------ |
| 1        | Cereza  | 100    |
| 2        | Fresa   | 300    |
| 3 y 4    | Durazno | 500    |
| 5 y 6    | Manzana | 700    |
| 7 y 8    | Uvas    | 1.000  |
| 9 y 10   | Nave    | 2.000  |
| 11 y 12  | Campana | 3.000  |
| 13 y más | Llave   | 5.000  |

Dibujos de 8×8, con píxeles de 3 px: 24×24 px centrados en la posición. `.` es transparente:

```
Cereza     Fresa      Durazno    Manzana
.....GG.   ...GG...   ....GG..   ....G...
...GG.G.   .GGGGGG.   ...GG...   ...G.G..
..G...G.   RRGRRGRR   .OOOOOO.   .RRRRRR.
.RR..G..   RWRRWRRR   OOWOOOOO   RRWRRRRR
RRRR.RR.   RRRWRRWR   OWOOOOOO   RWRRRRRR
RRWRRRRR   .RWRRRR.   OOOOOOOO   RRRRRRRR
.RR.RWRR   ..RRWR..   .OOOOOO.   .RRRRRR.
.....RR.   ...RR...   ..OOOO..   ..RR.RR.

Uvas       Nave       Campana    Llave
...GG...   Y..RR..Y   ...YY...   ..BBBB..
....G...   Y.RRRR.Y   ..YYYY..   .BB..BB.
.VVVVVV.   YYRWWRYY   .YWYYYY.   .BB..BB.
VWVVWVVV   .YYRRYY.   .YWYYYY.   ..BBBB..
.VVVVVV.   ..YYYY..   .YYYYYY.   ...WW...
.VWVVVV.   B..YY..B   YYYYYYYY   ...WWW..
..VVVV..   BB.YY.BB   BBBBBBBB   ...WW...
...VV...   .B.YY.B.   ...WW...   ...WWW..
```

**Panel lateral.** A la derecha del laberinto, en coordenadas del canvas: rótulo `FRUTAS` centrado en (726, 100), en negrita de 14 px monospace. Debajo, la fruta del nivel actual centrada en (726, 140) y las de los 6 niveles anteriores, de la más reciente a la más antigua, cada una 40 px más abajo. La última queda en y = 380. Muestra la fruta de cada nivel, se haya comido o no.

### Vida extra

Una sola por partida, cuando la puntuación llega a 10.000 o los pasa. Se suma en el mismo instante y se ve en el HUD. Si coincide con un contacto en el mismo subpaso, primero se suma la vida.

### Túnel

En la fila 14, columnas 0 a 5 y 22 a 27, los fantasmas normales y asustados usan esta velocidad. Los ojos y Pac-Man no cambian.

| Nivel   | Velocidad |
| ------- | --------- |
| 1       | 40 %      |
| 2 a 4   | 45 %      |
| 5 y más | 50 %      |

### Blinky acelerado

Según los elementos que quedan por comer, con las píldoras incluidas:

| Nivel    | Escalón 1: quedan | Velocidad            | Escalón 2: quedan | Velocidad            |
| -------- | ----------------- | -------------------- | ----------------- | -------------------- |
| 1        | 20 o menos        | 80 %                 | 10 o menos        | 85 %                 |
| 2        | 30 o menos        | 90 %                 | 15 o menos        | 95 %                 |
| 3 y 4    | 40 o menos        | 90 %                 | 20 o menos        | 95 %                 |
| 5        | 40 o menos        | 100 %                | 20 o menos        | 105 %                |
| 6 a 8    | 50 o menos        | 100 %                | 25 o menos        | 105 %                |
| 9 a 11   | 60 o menos        | 100 %                | 30 o menos        | 105 %                |
| 12 a 14  | 80 o menos        | 100 %                | 40 o menos        | 105 %                |
| 15 a 18  | 100 o menos       | 100 %                | 50 o menos        | 105 %                |
| 19 a 21  | 120 o menos       | 100 %                | 60 o menos        | 105 %                |
| 22 y más | 120 o menos       | `100 + nivel − 21` % | 60 o menos        | `105 + nivel − 21` % |

- Solo se aplica con Blinky en estado normal. Asustado, en el túnel, en la casa o como ojos, usa la velocidad de ese estado.
- En dispersión, su objetivo es la casilla de Pac-Man. Sigue invirtiendo su sentido en los cambios de fase.
- Después de perder una vida, queda suspendido hasta que Clyde empieza a salir de la casa.

### Salida de la casa

Reemplaza los tiempos de `pacman/01`. El turno es del primero que siga esperando, en el orden Pinky, Inky y Clyde. "Comer" incluye puntos y píldoras, no frutas.

**Contador propio.** Cada fantasma tiene uno; solo suma el del que está de turno. Sale al llegar a su límite; con límite 0, de inmediato.

| Nivel   | Pinky | Inky | Clyde |
| ------- | ----- | ---- | ----- |
| 1       | 0     | 30   | 60    |
| 2       | 0     | 0    | 50    |
| 3 y más | 0     | 0    | 0     |

Los contadores vuelven a 0 en cada nivel y se conservan al perder una vida.

**Contador general.** Al perder una vida se activa, desde 0, y reemplaza a los propios, que quedan congelados. Pinky sale con 7, Inky con 17 y Clyde con 32. Al llegar a 32 se desactiva y vuelven a contar los propios. Un nivel nuevo también lo desactiva.

**Tiempo sin comer.** Si Pac-Man pasa 4 s sin comer (3 s desde el nivel 5), sale el que está de turno. El reloj vuelve a 0 al comer, cuando sale un fantasma por este motivo y después de cada ¡LISTO!. Se detiene en las pausas.

El que revive en la casa sale de inmediato, sin contadores, como en `pacman/01`.

### Cruces sin subida

En las casillas (12, 11), (15, 11), (12, 23) y (15, 23), un fantasma normal no puede elegir arriba. Los asustados y los ojos sí.

### Pausa al comer

Pac-Man se detiene 1/60 s con cada punto y 3/60 s con cada píldora; los fantasmas siguen. La pausa se descuenta de su tiempo de avance, no en cuadros. En el nivel 1, su velocidad por un pasillo con puntos baja de 136,4 a unos 121 px/s, el 71 % que indica el original: menos que un fantasma.

### Giros anticipados

- Con un giro de 90° pedido, se aplica si Pac-Man está a 7 px o menos del centro de una casilla, antes o después de él, y la vecina en esa dirección es transitable.
- Desde ese momento avanza en la dirección nueva y, a la misma velocidad, corrige el otro eje hasta quedar centrado en el pasillo. Se mueve en diagonal durante ese tramo.
- Su casilla no cambia antes de tiempo: a 7 px del centro sigue dentro de ella, así que come el punto de la esquina.
- Mientras corrige no se aplica otro giro de 90°; queda pedido. El cambio de sentido sí se aplica, sin interrumpir la corrección.
- Los fantasmas siguen girando en el centro.

### Puntuación

Se agrega a la tabla de `pacman/01`:

| Evento       | Puntos                                   |
| ------------ | ---------------------------------------- |
| Fruta comida | De 100 a 5.000, según la tabla de frutas |

### Controles

Sin cambios.

### Colores

Se agregan a `games/pacman/constants.ts`:

| Elemento                     | Color     | Origen               |
| ---------------------------- | --------- | -------------------- |
| `R` de las frutas            | `#ff3b5c` | Igual que Blinky     |
| `G`                          | `#00ff88` | `--gr`               |
| `O`                          | `#ff9a4a` | `--bronze`           |
| `Y`                          | `#f5ff00` | `--ye`               |
| `V`                          | `#b48aff` | Violeta del catálogo |
| `B`                          | `#4d8bff` | Pieza J de Tetris    |
| `W`                          | `#d8f6ff` | `--tx`               |
| Puntos ganados con una fruta | `#ff9ad5` | Igual que Pinky      |
| Rótulo `FRUTAS`              | `#6f8a99` | `--dim`              |

### Convenciones

Las de `pacman/01`. El límite de 4 px por subpaso se mide en cada eje, también durante un giro anticipado.

## Plan de implementación

Cada paso deja el juego funcional.

1. Repasar `games/pacman/` y `SPEC pacman/01`.
2. Agregar a `games/pacman/constants.ts` los valores de esta spec, y a `games/pacman/maze.ts` las consultas de túnel y de cruce sin subida.
3. En `games/pacman/ghosts.ts` y `games/pacman/engine.ts`:
   - Velocidad en el túnel, cruces sin subida y Blinky acelerado.
   - Reemplazar la salida por tiempo por los contadores y el reloj sin comer. Borrar las constantes de 0, 4 y 8 s.
4. En `games/pacman/engine.ts`, agregar la pausa al comer y los giros anticipados.
5. Crear `games/pacman/fruits.ts` con los tipos, los puntos, la función de fruta por nivel y los 8 dibujos.
6. En `games/pacman/engine.ts`, agregar la aparición, la duración y la comida de frutas, y la vida extra. Todo se reinicia en `start`.
7. En `games/pacman/draw.ts`, dibujar la fruta, sus puntos ganados y el panel lateral. Si ¡LISTO! está en pantalla no hay fruta, porque comparten posición.
8. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado.

## Criterios de aceptación

**Frutas y vida extra**

- [ ] En el nivel 1 aparece una cereza al comer el elemento 70 y otra al comer el 170, debajo de la casa.
- [ ] La fruta desaparece sola entre 9 y 10 s después, sin contar pausas.
- [ ] Comer la cereza suma 100 puntos y los muestra 1 s sin detener el juego.
- [ ] La función de fruta por nivel devuelve los tipos y puntos de la tabla para los niveles 1 a 13, y Llave con 5.000 en el 50.
- [ ] Perder una vida con la fruta en pantalla la elimina, y esa aparición no se repite.
- [ ] Los 8 dibujos coinciden con los patrones de esta spec.
- [ ] El panel muestra 1 fruta en el nivel 1, 3 en el 3 y nunca más de 7, sin tocar el laberinto ni el borde del canvas.
- [ ] Llegar a 10.000 puntos suma una vida en el HUD, una sola vez por partida.
- [ ] JUGAR DE NUEVO permite ganar otra vez la vida extra y vacía el panel, salvo la cereza.

**Fantasmas**

- [ ] En el nivel 1, un fantasma avanza en el túnel a 68,2 px/s; Pac-Man conserva su velocidad.
- [ ] En el nivel 1, con 20 elementos restantes Blinky va al 80 %, y con 10, al 85 %. En el nivel 22 van al 101 y al 106 %.
- [ ] Con pocos puntos restantes, Blinky persigue a Pac-Man también en dispersión.
- [ ] Tras perder una vida, Blinky vuelve a la velocidad normal hasta que Clyde empieza a salir.
- [ ] En el nivel 1, comiendo sin parar, Pinky sale de inmediato, Inky al comer 30 elementos y Clyde 60 después.
- [ ] En el nivel 3, los tres salen de inmediato, uno tras otro.
- [ ] Tras perder una vida, salen al comer 7, 17 y 32 elementos.
- [ ] Sin comer, en el nivel 1 sale un fantasma cada 4 s; en el nivel 5, cada 3 s tras perder una vida.
- [ ] Un fantasma normal nunca sube desde las cuatro casillas marcadas; uno asustado puede hacerlo.

**Pac-Man**

- [ ] En un pasillo recto del nivel 1, Pac-Man es más lento sobre puntos (unos 121 px/s) que en uno vacío (136,4 px/s).
- [ ] Esas velocidades son iguales a 60 Hz y a 144 Hz.
- [ ] Con el giro pedido antes de la esquina, empieza a girar 7 px antes del centro y queda alineado después.
- [ ] Pedir el giro hasta 7 px después del centro también funciona.
- [ ] Al recortar una curva come el punto de la esquina y no atraviesa muros.

**Regresión**

- [ ] Se cumplen los criterios de `SPEC pacman/01`, salvo el de los tiempos de salida de Inky y Clyde, que esta etapa reemplaza.
- [ ] Una partida se guarda y aparece en el ranking, con sesión y como invitado, con la misma puntuación del HUD.
- [ ] No hay migraciones nuevas y `max_score` de `pacman` sigue en 1000000.
- [ ] Asteroids, Tetris, Arkanoid y Snake se siguen jugando igual que antes.
- [ ] No hay errores de consola, y `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** valores del arcade según The Pac-Man Dossier (https://pacman.holenet.info/): frutas, túnel, Blinky, contadores, pausas y tiempos sin comer.
- **Sí:** una sola etapa más. Lo que queda del original es sonido y escenas entre niveles, que no cambian la partida.
- **Sí:** el contador general se desactiva al llegar a 32 aunque Clyde ya haya salido. En el original sigue activo en ese caso y los fantasmas pueden quedar encerrados; es un error conocido.
- **Sí:** desde el nivel 22 Blinky suma lo mismo que los demás. Si no, sería más lento que ellos al acelerar.
- **Sí:** el panel muestra 7 frutas, como el original, pero al costado. El marcador inferior no existe en la plataforma.
- **Sí:** dibujos propios de 8×8 en lugar de los sprites originales. Evita archivos sin licencia.
- **No:** aviso en el canvas al ganar la vida extra. El HUD ya lo muestra.
- **No:** borrar las marcas de `pacman/01`. Es una decisión del usuario; ver Riesgos.
- **Supuesto:** la vida extra llega a los 10.000 puntos. Es el ajuste habitual del arcade, que era configurable.
- **Supuesto:** margen de 7 px para girar, equivalente a unos 3 px del original. Se usa el mismo valor antes y después del centro para simplificar.
- **Supuesto:** la fruta desaparece al perder una vida y sus puntos se ven 1 s. La fuente consultada no lo precisa.
- **Supuesto:** las casillas de los cruces sin subida son las cuatro indicadas. La fuente las señala en un diagrama, sin coordenadas.

## Riesgos

| Riesgo                                                                      | Mitigación                                                                                                                |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Las marcas de `pacman/01` no son comparables: no había frutas ni vida extra | Implementar esta etapa antes de publicar. Si ya hay marcas, el usuario decide si las borra; esta spec no las toca.        |
| Los giros anticipados desalinean a Pac-Man                                  | Solo corrige hacia el centro del pasillo y no acepta otro giro de 90° mientras tanto. Hay criterios de esquina y de muro. |
| Los contadores dejan a un fantasma encerrado                                | El reloj sin comer siempre libera al que está de turno, y al completar el nivel todo se reinicia.                         |
| La pausa al comer depende de los cuadros por segundo                        | Se mide en segundos y se descuenta del avance. Hay un criterio a 60 y 144 Hz.                                             |
| La Nave recuerda a Galaxian, otra marca registrada                          | El dibujo es propio y está aislado en `fruits.ts`. Confirmar los derechos junto con los de Pac-Man.                       |

## Qué **no** entra en esta spec

- Controles táctiles y gamepad.
- Sonido.
- Verificación de partidas en el servidor.
- Escenas entre niveles, otros laberintos y dos jugadores.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
