# SPEC salto-estelar/03 — Salto Estelar: enemigos y chispas

> **Estado:** Draft
> **Depende de:** SPEC 05, SPEC 06, SPEC 11, SPEC salto-estelar/01, SPEC salto-estelar/02
> **Fecha:** 2026-12-30
> **Objetivo:** Agregar a Salto Estelar dos enemigos propios y un disparo de chispas para derribarlos.

## Por qué existe esta spec

Tras la etapa 02, las zonas altas solo cambian en separación y velocidad. Los enemigos agregan un peligro que obliga a elegir ruta, y la chispa y el pisotón premian la puntería con puntos extra.

## Alcance

**Dentro:**

- Erizo: enemigo fijo. Medusa: enemigo que se desplaza.
- Disparo de chispas hacia arriba.
- Derribar con una chispa, un pisotón o un cometa: +50 puntos.
- Tocar un enemigo de lado o desde abajo termina la partida; el halo lo evita una vez.
- Control táctil FUEGO.
- Texto nuevo del catálogo.

**Fuera de alcance:**

- Enemigos que disparan, jefes y otros tipos: no previsto.
- Sonido y música: no previsto.
- Gamepad, verificación en el servidor, tests automatizados y multijugador.

## Modelo de datos

### Base de datos

Sin cambios: no hay migración. El `max_score` de 100000 ya cuenta los enemigos.

### Archivos

```
games/
  salto-estelar/
    constants.ts      valores y colores nuevos
    world.ts          enemigos en la generación
    engine.ts         chispas, contactos y golpe
    draw.ts           enemigos, chispas y Lumi golpeada
    index.ts          controles y botón FUEGO
lib/
  games.ts            texto `long`
```

### Contrato

Sin cambios en `games/types.ts` ni en `initialHud`.

### Ficha del catálogo

Solo cambia `long`:

> Ayuda a Lumi, una pequeña estrella caída, a volver al cielo. Rebota sola: guíala con las flechas, A y D o los botones táctiles, y dispara chispas con ESPACIO o FUEGO. Esquiva erizos y medusas, y no te quedes atrás: la pantalla sube y caer termina la partida.

### Reglas que cambian

| Regla          | En `salto-estelar/02` | En esta etapa                         |
| -------------- | --------------------- | ------------------------------------- |
| Fin de partida | Solo por caída        | Caída o golpe de un enemigo           |
| Halo           | Rescata de una caída  | Rescata de una caída o anula un golpe |
| Cometa         | Atraviesa todo        | Además derriba enemigos               |
| Puntuación     | Altura y destellos    | Además, 50 por enemigo derribado      |
| Acciones       | `left`, `right`       | `left`, `right`, `fire`               |

Lo demás sigue como en las etapas 01 y 02.

### Enemigos

| Enemigo | Movimiento                                                           | Radio |
| ------- | -------------------------------------------------------------------- | ----- |
| Erizo   | Fijo                                                                 | 14 px |
| Medusa  | Horizontal a 70 px/s; se refleja cuando su centro llega a 14 o a 466 | 14 px |

Su altitud es la de su centro.

**Aparición.** Al generar cada enlace que no sea el suelo, con la zona de la altitud del enlace anterior:

| Zona    | Probabilidad por enlace | Tipo                    |
| ------- | ----------------------- | ----------------------- |
| 1 y 2   | 0 %                     | —                       |
| 3 y 4   | 4 %                     | Erizo                   |
| 5 a 7   | 6 %                     | Erizo o medusa, al 50 % |
| 8 y más | 8 %                     | Erizo o medusa, al 50 % |

- Debe haber al menos 3 enlaces desde el último enemigo.
- Altitud: `anterior + round(separación / 2)`.
- Centro en `x`: al azar entre 14 y 466, a 100 px o más (distancia envuelta) de los centros de los dos enlaces. Se prueban 10 posiciones; si ninguna sirve, no hay enemigo.
- La medusa empieza hacia un lado al azar.
- En un hueco con enemigo no se genera cristal. El enemigo se decide antes que el cristal.
- Se elimina cuando su altitud más 14 queda por debajo de la cámara.

### Chispas

| Regla     | Valor                                                                                |
| --------- | ------------------------------------------------------------------------------------ |
| Origen    | La `x` de Lumi, en su borde superior (pies + 29)                                     |
| Dirección | Recta hacia arriba                                                                   |
| Velocidad | 900 px/s                                                                             |
| Radio     | 4 px                                                                                 |
| Cadencia  | Una por pulsación; las pulsaciones antes de 0,3 s desde la anterior se descartan     |
| Impacto   | Distancia envuelta entre centros menor que 18 px: desaparecen la chispa y el enemigo |
| Fin       | Al superar `cámara + 600`                                                            |

Atraviesa plataformas y objetos. No rompe cristales. Mantener el botón no repite. Se puede disparar durante un cometa.

### Contacto con un enemigo

Hay contacto cuando la distancia envuelta entre el centro de Lumi (13 px sobre los pies) y el del enemigo es menor que 26 px. Se aplica el primer caso que corresponda:

1. **Pisotón:** Lumi cae (`vy` < 0) y sus pies, en el paso anterior, estaban a la altitud del centro del enemigo o más arriba. El enemigo se derriba, +50 y rebote de 700 px/s.
2. **Cometa activo:** el enemigo se derriba, +50.
3. **Halo en poder:** se consume y el enemigo se derriba, sin puntos.
4. **Golpe:** la partida termina.

**Golpe.** Lumi se vuelve gris, pierde la velocidad y cae con gravedad sin chocar con nada. La cámara y todo lo demás se detienen. No acepta entrada. Tras 1,2 s se llama a `onGameOver`. El halo no rescata esa caída, porque ya no estaba en poder.

**Orden de cada paso.**

1. Movimiento horizontal.
2. Deriva y medusas.
3. Avance de las chispas y sus impactos.
4. Movimiento vertical o cometa.
5. Apoyo en plataformas.
6. Objetos.
7. Contacto con enemigos.
8. Cámara.
9. Altitud máxima, puntos y zona.
10. Generación y eliminación.
11. Caída y halo.

### Puntuación

| Evento                                       | Puntos                       |
| -------------------------------------------- | ---------------------------- |
| Altura                                       | `floor(altitud máxima / 10)` |
| Destello recogido                            | 20                           |
| Enemigo derribado (chispa, pisotón o cometa) | 50                           |

### Controles

| Tecla             | Acción            |
| ----------------- | ----------------- |
| `←` `→`           | Mover             |
| `A` `D`           | Mover             |
| `ESPACIO` `↑` `W` | Disparar          |
| `P`               | Pausar y reanudar |

`W` se detecta por posición física (`e.code`). ESPACIO con el foco en un botón o enlace no dispara. La pantalla de inicio muestra las cuatro filas.

### Controles táctiles

Se agrega un botón a la botonera:

| `slot`    | `action` | `text` | `label`             | Al mantener |
| --------- | -------- | ------ | ------------------- | ----------- |
| `primary` | `fire`   | FUEGO  | Disparar una chispa | No repite   |

Los botones `left` y `right` no cambian. `hints`:

| Teclas  | Acción              |
| ------- | ------------------- |
| `← →`   | Mover a Lumi        |
| `FUEGO` | Disparar una chispa |

### Colores

Se agregan a `games/salto-estelar/constants.ts`:

| Elemento             | Color     |
| -------------------- | --------- |
| Erizo                | `#ff006e` |
| Medusa               | `#ff3b5c` |
| Ojos de los enemigos | `#d8f6ff` |
| Chispa               | `#d8f6ff` |
| Lumi golpeada        | `#4a5a70` |

### Dibujo

- **Erizo.** Círculo de radio 9 con 8 púas hasta el radio 14 y dos ojos de 3×3 px.
- **Medusa.** Media cúpula de 28×16 px y tres tentáculos de 12 px que ondulan cada 0,6 s.
- **Chispa.** Rombo de 8×12 px.
- **Derribo.** 6 partículas del color del enemigo que se abren y se desvanecen en 0,3 s.
- Los dos enemigos se distinguen por la forma, no solo por el color.

### Convenciones

Las de `salto-estelar/01`.

## Plan de implementación

Cada paso deja el juego funcional.

1. Repasar `games/salto-estelar/`, `SPEC salto-estelar/01` y `SPEC salto-estelar/02`.
2. Agregar la acción `fire`: teclado, `press`, cadencia y chispas en `engine.ts`; dibujo en `draw.ts`.
3. En `games/salto-estelar/index.ts`, agregar el control y el botón `primary`.
4. Agregar los valores de enemigos a `constants.ts` y su generación a `world.ts`, todavía sin contacto.
5. En `engine.ts`, agregar impactos, contactos, golpe y puntos, en el orden indicado. Reiniciar en `start` enemigos, chispas y cadencia. `pause` descarta una pulsación de disparo pendiente.
6. Actualizar `long` en `lib/games.ts`.
7. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil en vertical y en horizontal.

## Criterios de aceptación

**Disparo**

- [ ] ESPACIO, `↑`, `W` y FUEGO lanzan una chispa hacia arriba, una por pulsación.
- [ ] Dos pulsaciones separadas menos de 0,3 s lanzan una sola chispa.
- [ ] Una chispa atraviesa plataformas sin romper cristales y derriba el primer enemigo que toca, con +50.
- [ ] `/juegos/salto-estelar` muestra el texto `long` nuevo.
- [ ] Se puede mover y disparar a la vez con teclado y con dos dedos.

**Enemigos**

- [ ] No hay enemigos en las zonas 1 y 2; las medusas aparecen desde la zona 5.
- [ ] Entre dos enemigos hay al menos 3 enlaces, y ninguno comparte hueco con un cristal.
- [ ] La medusa va a 70 px/s y se refleja en los bordes.
- [ ] Caer sobre un enemigo lo derriba, suma 50 y rebota.
- [ ] Un cometa activo derriba enemigos al atravesarlos y suma 50.
- [ ] Sin halo, tocar un enemigo de lado o desde abajo deja a Lumi gris, cayendo 1,2 s sin control, y abre el modal.
- [ ] Con halo, ese contacto consume el halo, quita el enemigo y la partida sigue.

**Regresión**

- [ ] Se cumplen los criterios de `SPEC salto-estelar/01` y `SPEC salto-estelar/02`, salvo que la partida también termina por un golpe y `↑` ahora dispara.
- [ ] El canvas sigue sin mostrar puntuación, nivel ni GAME OVER.
- [ ] No hay migraciones nuevas y `max_score` de `salto-estelar` sigue en 100000.
- [ ] La cruceta y FUEGO caben y funcionan en 320×480 y 568×250.
- [ ] No hay errores de consola, y `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** enemigos propios (erizo y medusa) y disparo llamado chispa, con nombres y dibujos creados para este juego. No se copia ningún monstruo de otro juego comercial.
- **Sí:** disparo solo hacia arriba. Basta un botón y apuntar consiste en colocarse.
- **Sí:** pisotón además de chispa. Se apoya en la mecánica central.
- **Sí:** el golpe termina la partida. Coherente con la falta de vidas; el halo da la única excepción.
- **Sí:** enemigos separados en 100 px de los centros de los enlaces. Así un erizo nunca está sobre el punto de apoyo de una plataforma firme; la medusa, al moverse, sí puede pasar por él.
- **No:** sonido. Si llega, será con sonidos propios en otra spec.
- **Supuesto:** probabilidades, velocidades, radios, cadencia y 50 puntos por enemigo son diseño propio, porque no hay un original que copiar. No se probaron.

## Riesgos

| Riesgo                                                                                 | Mitigación                                                                                       |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Las marcas de la etapa 02 no son comparables: cambia la dificultad y hay puntos nuevos | Implementar las tres etapas antes de publicar. Si ya hay marcas, el usuario decide si las borra. |
| Una medusa o una deriva dejan un paso difícil                                          | Se puede disparar, esperar rebotando o rodear por el borde lateral.                              |
| `↑` deja de ser una tecla sin efecto y sorprende                                       | Aparece en los controles de la pantalla de inicio.                                               |
| Los enemigos superan el cálculo de `max_score`                                         | La cota cuenta 8 % en todas las plataformas, más que la frecuencia real, y deja margen.          |

## Qué **no** entra en esta spec

- Más enemigos, jefes y disparos enemigos.
- Sonido y música.
- Skins.
- Gamepad.
- Verificación de partidas en el servidor.
- Tests automatizados y multijugador.

Cada uno, si llega, va en su propia spec.
