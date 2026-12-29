# SPEC invaders/03 — Space Invaders: sonido y marcha que acelera

> **Estado:** Draft
> **Depende de:** SPEC invaders/02
> **Fecha:** 2026-12-29
> **Objetivo:** Agregar a Space Invaders la marcha de cuatro notas que se acelera y los efectos de disparo, explosiones, nave y vida extra, sintetizados en el navegador.

## Por qué existe esta spec

En el arcade, la marcha grave que se acelera a medida que caen los invasores es la señal principal de peligro. Las etapas anteriores son mudas. Esta spec agrega el sonido sin archivos, generado con Web Audio.

## Alcance

**Dentro:**

- Marcha de cuatro notas, con su ritmo según los invasores vivos.
- Efectos para disparo propio, invasor destruido, cañón destruido, nave en pantalla, nave destruida y vida extra.
- Silencio al pausar, al salir y al terminar.

**Fuera de alcance, no previsto:**

- Botón de silencio, control de volumen y música.
- Archivos o grabaciones del original.
- Sonido en los demás juegos.
- Skins, dos jugadores, gamepad, verificación en el servidor y tests automatizados.

## Modelo de datos

### Base de datos

Sin cambios: no hay migración.

### Archivos

```
games/
  invaders/
    sounds.ts         nuevo: contexto de audio y efectos sintetizados
    constants.ts      notas, duraciones, volúmenes y tabla de ritmo
    engine.ts         cuándo suena cada efecto y ciclo de vida
```

No se agregan archivos en `public/` y `proxy.ts` no cambia.

### Contrato

Sin cambios en `games/types.ts`, `games/invaders/index.ts` ni `initialHud`.

### Reglas que cambian

| Regla     | En `invaders/02` | En esta etapa             |
| --------- | ---------------- | ------------------------- |
| Sonido    | No hay           | Marcha y 6 efectos        |
| `pause`   | Detiene el bucle | Además silencia           |
| `destroy` | Descarta todo    | Además cierra el contexto |

Las reglas de juego, los puntos y la dificultad no cambian.

### Efectos

Los volúmenes son la ganancia máxima, de 0 a 1. Todos terminan con 10 ms de bajada, para evitar chasquidos.

| Efecto            | Cuándo suena               | Síntesis                                                | Duración                            | Volumen |
| ----------------- | -------------------------- | ------------------------------------------------------- | ----------------------------------- | ------- |
| Marcha            | Según la tabla de ritmo    | Onda cuadrada; notas 98, 87,3, 82,4 y 73,4 Hz, en ciclo | 90 ms por nota                      | 0,20    |
| Disparo           | Al salir un disparo propio | Onda cuadrada que baja de 1.200 a 300 Hz                | 150 ms                              | 0,08    |
| Invasor destruido | Al destruirlo              | Onda cuadrada que baja de 400 a 80 Hz                   | 200 ms                              | 0,12    |
| Cañón destruido   | Golpe o invasión           | Ruido blanco con filtro paso bajo de 1.200 a 100 Hz     | 900 ms                              | 0,25    |
| Nave en pantalla  | Mientras cruza             | Onda triangular de 600 Hz, oscilando ±200 Hz a 8 Hz     | Mientras cruza                      | 0,08    |
| Nave destruida    | Al acertarla               | Onda cuadrada: 1.000, 800, 1.200, 900 y 1.400 Hz        | 5 notas de 70 ms                    | 0,12    |
| Vida extra        | Al sumarla                 | Onda cuadrada de 1.500 Hz                               | 6 pitidos de 60 ms, uno cada 120 ms | 0,12    |

Los efectos pueden superponerse.

### Ritmo de la marcha

El intervalo entre notas se mide en ticks enemigos, así que desde la oleada 10 el factor enemigo también lo acorta.

| Invasores vivos | Ticks |
| --------------- | ----- |
| 50 a 55         | 52    |
| 43 a 49         | 46    |
| 36 a 42         | 39    |
| 28 a 35         | 34    |
| 22 a 27         | 28    |
| 17 a 21         | 24    |
| 13 a 16         | 21    |
| 10 a 12         | 19    |
| 8 y 9           | 16    |
| 7               | 14    |
| 6               | 13    |
| 5               | 12    |
| 4               | 11    |
| 3               | 9     |
| 2               | 7     |
| 1               | 5     |

- La marcha suena solo en la partida normal, no en la aparición, la pérdida de una vida, la oleada completada ni el final.
- Sigue sonando mientras la formación se detiene por una explosión.
- En cada oleada vuelve a la primera nota y su contador empieza en 0. La primera suena al cumplirse el primer intervalo.
- Al perder una vida, el contador se detiene y después continúa.

### Puntuación

Sin cambios.

### Controles

Sin cambios.

### Controles táctiles

Sin cambios.

### Colores

Sin cambios.

### Convenciones

- Se suman a las de `invaders/01`.
- El contexto de audio se crea en el primer `start`, que ocurre por una acción del usuario, y vive dentro de `create`.
- `start` y `resume` reactivan el contexto.
- `pause` detiene los efectos en curso y suspende el contexto. `resume` vuelve a encender el sonido de la nave si está cruzando.
- El sonido de la nave se calla mientras está detenida por la pérdida de una vida.
- Al terminar la partida se detiene la nave; el efecto del cañón se oye completo.
- `destroy` detiene todo, cierra el contexto y es idempotente.
- Si el navegador no permite crear o reactivar el contexto, el juego sigue sin sonido y sin errores.

## Plan de implementación

Cada paso deja el juego funcional.

1. Repasar `games/invaders/`, `games/arkanoid/sounds.ts` y `SPEC invaders/02`.
2. Agregar a `games/invaders/constants.ts` los valores de "Efectos" y la tabla de ritmo.
3. Crear `games/invaders/sounds.ts`: una función que crea el contexto a pedido y devuelve cómo reproducir cada efecto, encender y apagar la nave, suspender, reanudar y cerrar. El ruido blanco se genera una vez por contexto.
4. En `games/invaders/engine.ts`, conectar el ciclo de vida y los efectos de disparo, destrucción, nave y vida extra.
5. En `games/invaders/engine.ts`, agregar la marcha con su contador de ticks enemigos.
6. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con teclado y con emulación táctil.
7. Pedir al usuario una prueba de sonido en un teléfono real y esperar el resultado. Si no hay uno disponible, informar qué quedó sin probar.

## Criterios de aceptación

**Sonido**

- [ ] La marcha recorre las 4 notas en ciclo, con 52 ticks entre notas con 55 invasores y 5 con 1.
- [ ] La marcha se acelera al destruir invasores y vuelve al ritmo inicial en cada oleada.
- [ ] No suena durante la aparición, la pérdida de una vida ni entre oleadas.
- [ ] Disparar, destruir un invasor y perder el cañón producen su efecto.
- [ ] La nave suena mientras cruza y se calla al salir o al acertarla.
- [ ] Acertar la nave y ganar la vida extra producen su efecto.
- [ ] Dos efectos a la vez se oyen sin cortarse.

**Ciclo de vida**

- [ ] Pausar silencia todo y reanudar recupera la marcha y la nave.
- [ ] Al terminar la partida, después del efecto del cañón no suena nada.
- [ ] Cambiar de pestaña, salir del juego o navegar a otra página deja todo en silencio.
- [ ] JUGAR DE NUEVO no duplica la marcha.
- [ ] Jugar 10 partidas seguidas no crea más de un contexto de audio.
- [ ] Sin Web Audio disponible, el juego funciona y no hay errores de consola.
- [ ] En un dispositivo táctil, el sonido se escucha desde la primera partida.

**Regresión**

- [ ] Se cumplen los criterios de `SPEC invaders/01` y `SPEC invaders/02`.
- [ ] No cambian velocidades, puntos ni `max_score`, y no hay migraciones ni archivos nuevos en `public/`.
- [ ] Arkanoid sigue sonando igual y los demás juegos no cambian.
- [ ] No hay errores de consola, y `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** una tercera etapa para el sonido. La marcha que acelera es parte de la identidad del original y se puede agregar sin tocar reglas.
- **Sí:** síntesis con Web Audio en vez de archivos. Las grabaciones del original no tienen licencia clara.
- **No:** botón de silencio. La plataforma no tiene uno y corresponde a una spec común a todos los juegos.
- **Sí:** el ritmo usa ticks enemigos. Mantiene la relación entre sonido y velocidad en las oleadas altas.
- **Supuesto:** tabla de ritmo del original, escrita de memoria y sin verificar.
- **Supuesto:** frecuencias, duraciones, formas de onda y volúmenes. Imitan de forma aproximada los efectos del original; no se midieron.
- **Supuesto:** la marcha usa su propio contador y no las pasadas de la formación, como el original.

## Riesgos

| Riesgo                                                              | Mitigación                                                                           |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| El sonido no se puede silenciar dentro del juego                    | Volúmenes bajos; queda el silencio de la pestaña o del sistema.                      |
| Las notas graves casi no se oyen en el parlante de un teléfono      | La onda cuadrada tiene armónicos audibles. Probar en un teléfono real.               |
| El navegador bloquea el audio o el teléfono está en modo silencioso | El contexto se crea al pulsar JUGAR. Sin sonido, el juego funciona igual.            |
| Next oculta la página al navegar y el sonido de la nave sigue       | `destroy` corre en el cleanup del reproductor y cierra el contexto. Hay un criterio. |

## Qué **no** entra en esta spec

- Botón de silencio, volumen y música.
- Archivos de audio.
- Sonido en los demás juegos.
- Skins, dos jugadores y gamepad.
- Verificación de partidas en el servidor.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
