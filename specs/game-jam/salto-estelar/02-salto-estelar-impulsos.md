# SPEC salto-estelar/02 — Salto Estelar: destellos e impulsos

> **Estado:** Draft
> **Depende de:** SPEC 05, SPEC 06, SPEC 11, SPEC salto-estelar/01
> **Fecha:** 2026-12-30
> **Objetivo:** Agregar a Salto Estelar destellos que suman puntos y tres objetos (púlsar, cometa y halo) que dan altura o salvan de una caída.

## Por qué existe esta spec

`SPEC salto-estelar/01` deja una partida completa, pero la única decisión es a qué plataforma ir. Los destellos premian desviarse, y los objetos dan momentos de impulso y una segunda oportunidad.

## Alcance

**Dentro:**

- Destellos: +20 puntos cada uno.
- Púlsar: un rebote mucho más alto.
- Cometa: ascenso sostenido durante 2 s.
- Halo: un rescate al caer bajo la pantalla.
- Aparición al azar sobre plataformas firmes.
- Indicadores propios en los laterales del canvas.

**Fuera de alcance:**

- Enemigos y disparo: etapa 03.
- Más objetos, tienda o mejoras permanentes: no previsto.
- Sonido y música: no previsto.
- Gamepad, verificación en el servidor, tests automatizados y multijugador.

## Modelo de datos

### Base de datos

Sin cambios: no hay migración. El `max_score` de 100000 ya cuenta los destellos y la altura de los impulsos.

### Archivos

```
games/
  salto-estelar/
    constants.ts      valores y colores nuevos
    world.ts          objetos en la generación
    engine.ts         recogida, impulsos y rescate
    draw.ts           objetos e indicadores
```

`games/salto-estelar/index.ts` no cambia.

### Contrato

Sin cambios en `games/types.ts` ni en `initialHud`.

### Reglas que cambian

| Regla                | En `salto-estelar/01`        | En esta etapa                                |
| -------------------- | ---------------------------- | -------------------------------------------- |
| Puntuación           | `floor(altitud máxima / 10)` | Lo mismo + 20 × destellos                    |
| Velocidad de rebote  | 700 px/s siempre             | 1.150 px/s sobre un púlsar                   |
| Movimiento vertical  | Siempre con gravedad         | Con cometa, 750 px/s constantes              |
| Caer bajo la cámara  | Termina la partida           | Con halo, rescata una vez                    |
| Plataformas firmes   | Vacías                       | Pueden llevar un objeto                      |
| Laterales del canvas | Estrellas y marco            | Además, impulso activo y cuenta de destellos |

Lo demás sigue como en `salto-estelar/01`: física, zonas, plataformas, cámara y controles.

### Aparición

Solo en enlaces **firmes** (no en suelo, deriva ni cristal). Al generar cada uno se saca un número `r` al azar en [0, 1):

| `r`            | Objeto   | Condición                                           | Probabilidad |
| -------------- | -------- | --------------------------------------------------- | ------------ |
| < 0,15         | Destello | —                                                   | 15 %         |
| 0,15 a < 0,18  | Púlsar   | —                                                   | 3 %          |
| 0,18 a < 0,19  | Cometa   | Zona 2 o más                                        | 1 %          |
| 0,19 a < 0,196 | Halo     | Zona 3 o más, sin halo en poder ni otro en el mundo | 0,6 %        |

Si no se cumple la condición, o `r` es 0,196 o más, la plataforma queda vacía. La zona es la de la altitud del enlace anterior. Cada objeto desaparece junto con su plataforma.

### Objetos

El centro de Lumi está 13 px sobre sus pies. Se recoge un objeto flotante cuando la distancia entre ambos centros (horizontal envuelta) es menor que el radio de contacto.

| Objeto   | Posición                                      | Contacto                                                          | Efecto                                  |
| -------- | --------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------- |
| Destello | Centro 36 px sobre el centro de su plataforma | < 22 px                                                           | +20 puntos y desaparece                 |
| Cometa   | Igual                                         | < 24 px                                                           | Inicia el ascenso y desaparece          |
| Halo     | Igual                                         | < 24 px                                                           | Se guarda (máximo 1) y desaparece       |
| Púlsar   | Sobre la plataforma, centrado, 30×8 px        | Al apoyarse con distancia envuelta de 26 px o menos entre centros | Rebote de 1.150 px/s (sube unos 472 px) |

- **Púlsar.** No se consume. Apoyarse fuera de él da el rebote normal.
- **Cometa.** Durante 2 s, `vy` = 750 px/s, sin gravedad ni apoyo en plataformas; se puede mover en horizontal. Al terminar, `vy` = 700 y vuelve la gravedad. Con un cometa activo no se recoge otro, que queda en su sitio. Sí se recogen destellos y halos. Suma unos 1.675 px.
- **Halo.** Cuando se cumpliría la condición de fin, se consume, los pies pasan a la altitud de la cámara y `vy` = 1.200 px/s (sube unos 514 px). La partida sigue.
- La pausa detiene el tiempo del cometa. JUGAR DE NUEVO lo cancela y quita el halo y los destellos.

**Orden de cada paso.** El de `salto-estelar/01`, con estos cambios:

- En el paso 3, con cometa activo se avanza a 750 px/s y se descuenta su tiempo; el paso 4 no se aplica.
- En el paso 4, al apoyarse en una plataforma con púlsar se usa 1.150 en lugar de 700.
- Entre los pasos 4 y 5 se recogen los objetos.
- En el paso 6, los puntos incluyen los destellos.
- En el paso 8, antes de terminar se comprueba el halo.

### Puntuación

| Evento            | Puntos                       |
| ----------------- | ---------------------------- |
| Altura            | `floor(altitud máxima / 10)` |
| Destello recogido | 20                           |

Púlsar, cometa y halo no suman por sí mismos; la altura que dan sí.

### Controles y controles táctiles

Sin cambios: todos los objetos actúan por contacto.

### Colores

Se agregan a `games/salto-estelar/constants.ts`:

| Elemento           | Color     |
| ------------------ | --------- |
| Destello           | `#ff9ad5` |
| Púlsar             | `#ff9a4a` |
| Cometa y su estela | `#ffd700` |
| Halo               | `#7dff4a` |
| Rótulos            | `#6f8a99` |
| Cifras             | `#d8f6ff` |

### Dibujo

- **Destello.** Estrella de 4 puntas de radio 9, que late entre 0,85 y 1 de escala cada 0,8 s.
- **Púlsar.** Dos óvalos concéntricos de 30×8 px sobre la plataforma. Al activarse, el exterior se expande y se desvanece en 150 ms.
- **Cometa.** Círculo de radio 10 con tres líneas de estela de 16 px hacia abajo. Activo: estela de 40 px bajo Lumi.
- **Halo.** Anillo de radio 10 y 3 px de grosor. En poder: anillo de radio 20 alrededor de Lumi.
- **Lateral izquierdo (x = 80).** Con cometa activo, rótulo `COMETA` en y = 280 y barra de 100×10 px en (30, 296) que se vacía. Con halo en poder, rótulo `HALO` en y = 340 y anillo de radio 14 centrado en y = 372.
- **Lateral derecho (x = 720).** Rótulo `DESTELLOS` en y = 280 y la cantidad recogida en y = 310.
- Rótulos en negrita de 14 px monospace; cifra en negrita de 24 px; todo centrado.

### Convenciones

Las de `salto-estelar/01`.

## Plan de implementación

Cada paso deja el juego funcional.

1. Repasar `games/salto-estelar/` y `SPEC salto-estelar/01`.
2. Agregar a `games/salto-estelar/constants.ts` los valores, probabilidades y colores de esta spec.
3. En `games/salto-estelar/world.ts`, asignar el objeto al generar cada enlace firme.
4. Agregar los destellos: recogida y puntos en `engine.ts`; dibujo y cuenta en `draw.ts`.
5. Agregar el púlsar en `engine.ts` y `draw.ts`.
6. Agregar el cometa, con su estela y su barra.
7. Agregar el halo: recogida, rescate, anillo e indicador. Reiniciar en `start` destellos, cometa y halo.
8. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil.

## Criterios de aceptación

**Destellos y púlsar**

- [ ] Recoger un destello suma 20 puntos en el HUD y sube la cuenta del lateral derecho.
- [ ] Un destello suma una sola vez.
- [ ] Apoyarse en un púlsar lanza a Lumi unos 472 px; apoyarse a más de 26 px de su centro da el rebote normal.
- [ ] El púlsar vuelve a funcionar en un segundo apoyo.

**Cometa y halo**

- [ ] El cometa sube a Lumi a 750 px/s durante 2 s, sin contar pausas, atravesando plataformas.
- [ ] Durante el cometa se puede mover en horizontal y recoger destellos.
- [ ] Al terminar, Lumi sube 175 px más y vuelve a caer con normalidad.
- [ ] La barra `COMETA` se vacía en los 2 s y desaparece.
- [ ] Con halo, caer bajo la pantalla lo consume y lanza a Lumi desde el borde inferior.
- [ ] La segunda caída, sin halo, termina la partida.
- [ ] Nunca hay más de un halo en poder ni más de uno en el mundo sin recoger.

**Aparición**

- [ ] Los objetos solo aparecen sobre plataformas firmes, uno como máximo en cada una.
- [ ] En la zona 1 no hay cometas, y en las zonas 1 y 2 no hay halos.
- [ ] En 100.000 sorteos de zona 3 o más, evaluados como si no hubiera halo en poder ni en el mundo, las frecuencias quedan a menos de un 10 % relativo de 15 %, 3 %, 1 % y 0,6 %. Se verifica con una comprobación temporal.
- [ ] Con halo en poder se ven el anillo alrededor de Lumi y el rótulo `HALO`; al consumirlo desaparecen.

**Regresión**

- [ ] Se cumplen los criterios de `SPEC salto-estelar/01`, salvo que los puntos incluyen destellos y la primera caída con halo no termina la partida.
- [ ] El canvas sigue sin mostrar puntuación, nivel ni GAME OVER.
- [ ] No hay migraciones nuevas y `max_score` de `salto-estelar` sigue en 100000.
- [ ] Una partida se guarda y aparece en el ranking, con sesión y como invitado, con la misma puntuación del HUD.
- [ ] No hay errores de consola, y `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** objetos propios (destello, púlsar, cometa, halo), con nombre y dibujo creados para este juego. No se copia ninguno de otro juego comercial.
- **Sí:** todos actúan por contacto. No agregan botones.
- **Sí:** objetos solo en plataformas firmes. Se ven venir y no dependen del momento de una móvil.
- **Sí:** un solo halo. Acumularlos alargaría las partidas sin medir habilidad.
- **Sí:** el halo no frena la cámara. Rescata, pero no cambia la dificultad.
- **No:** contador de destellos en el HUD. Es un dato secundario y va en el canvas.
- **Supuesto:** probabilidades, velocidades, duraciones y 20 puntos por destello son diseño propio, porque no hay un original que copiar. No se probaron.

## Riesgos

| Riesgo                                                                       | Mitigación                                                                                                            |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Las marcas de la etapa 01 no son comparables: no había destellos ni impulsos | Implementar esta etapa antes de publicar. Si ya hay marcas, el usuario decide si las borra; esta spec no las toca.    |
| El azar de los objetos pesa en la marca                                      | Probabilidades bajas; la altura sigue siendo la mayor parte de los puntos.                                            |
| Al terminar un cometa no hay una plataforma cómoda debajo                    | Se puede dirigir a Lumi durante todo el ascenso y, bajo el punto más alto, quedan 300 px de pantalla con plataformas. |
| Los impulsos superan el cálculo de `max_score`                               | La cota admite 450 px/s sostenidos y deja un 49 % de margen; los impulsos son poco frecuentes.                        |

## Qué **no** entra en esta spec

- Enemigos y disparo (etapa 03).
- Más objetos y mejoras permanentes.
- Sonido y música.
- Gamepad.
- Verificación de partidas en el servidor.
- Tests automatizados y multijugador.

Cada uno, si llega, va en su propia spec.
