# SPEC salto-estelar/01 — Salto Estelar: juego jugable con ranking

> **Estado:** Draft
> **Depende de:** SPEC 05, SPEC 06, SPEC 07, SPEC 11
> **Fecha:** 2026-12-30
> **Objetivo:** Hacer jugable Salto Estelar en `/juegos/salto-estelar/jugar`, un juego original de salto vertical sin fin, con motor propio en TypeScript, controles táctiles y su ranking global.

## Por qué existe esta spec

La plataforma no tiene un juego de plataformas ni de ascenso sin fin. Salto Estelar cubre ese hueco con un género que se entiende en segundos: el personaje rebota solo, el jugador lo guía y la altura es la marca.

**La idea.** Lumi, una pequeña estrella que se cayó del cielo, quiere volver. Rebota de plataforma en plataforma mientras la pantalla sube. Si queda por debajo del borde inferior, la partida termina.

## Alcance

**Dentro:**

- Motor en `games/salto-estelar/`, sin React ni dependencias nuevas.
- Rebote automático al caer sobre una plataforma.
- Movimiento horizontal con inercia corta; salir por un lado hace entrar por el otro.
- Plataformas firmes, de deriva (móviles) y de cristal (se rompen sin rebote).
- Generación al azar con un camino siempre alcanzable.
- Cámara que solo sube: sigue a Lumi y además avanza sola, cada vez más rápido.
- Zonas de 2.000 px con plataformas más separadas, más angostas y más móviles.
- Puntos por altura máxima. Una caída termina la partida, sin vidas.
- Controles táctiles: botonera izquierda y derecha, declarada en `touch`.
- Ficha en `lib/games.ts`, con la categoría nueva "Plataformas".
- Fila en la tabla `games` y registro en `games/registry.ts`.

**Fuera de alcance:**

- Destellos, púlsar, cometa y halo: etapa 02.
- Enemigos y disparo: etapa 03.
- Sonido y música: no previsto.
- Skins: las propone el agente `skin-designer` al terminar.
- Gamepad, ratón e inclinación del dispositivo: no previsto.
- Verificación de partidas en el servidor, tests automatizados y multijugador.

No hay vista previa en `components/previews/` que retirar: el juego es nuevo.

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`            | `title`       | `max_score` |
| --------------- | ------------- | ----------- |
| `salto-estelar` | Salto Estelar | 100000      |

El juego no tiene un máximo exacto, pero la cámara lo acota. Lumi sube como mucho 175 px cada 0,5 s, es decir 350 px/s. La cámara sola alcanza esa velocidad en la zona 171 (340.000 px, 34.000 puntos). El tope cubre las tres etapas:

| Concepto (cota holgada)                                                | Cuenta            | Puntos     |
| ---------------------------------------------------------------------- | ----------------- | ---------- |
| Altura con los impulsos de la etapa 02: se admiten 450 px/s (zona 221) | 440.000 px ÷ 10   | 44.000     |
| Destellos (etapa 02): unas 3.300 plataformas con separación media 135  | 3.300 × 15 % × 20 | 9.900      |
| Enemigos (etapa 03)                                                    | 3.300 × 8 % × 50  | 13.200     |
| **Total**                                                              |                   | **67.100** |

### Archivos

```
games/
  salto-estelar/
    index.ts          exporta `saltoEstelar`, el GameModule
    engine.ts         bucle, estado, entrada, física, cámara y fin de partida
    world.ts          zonas y generación de plataformas
    draw.ts           dibujo del fondo, las plataformas y Lumi
    constants.ts      medidas, tiempos, puntos y colores
```

### Contrato

Sin cambios en `games/types.ts`. `initialHud` es `{ score: 0, level: 1 }`: no hay VIDAS.

En el HUD, NIVEL es la zona, sin tope.

### Ficha del catálogo

`"salto-estelar"` se agrega a `GameId`, y esta entrada, al final de `GAMES`:

| Campo      | Valor                                                                                                                                                                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`       | `salto-estelar`                                                                                                                                                                                                                                      |
| `title`    | Salto Estelar                                                                                                                                                                                                                                        |
| `category` | Plataformas                                                                                                                                                                                                                                          |
| `icon`     | 🌠                                                                                                                                                                                                                                                   |
| `color`    | `#4d8bff`                                                                                                                                                                                                                                            |
| `short`    | Rebota de plataforma en plataforma y no caigas.                                                                                                                                                                                                      |
| `long`     | Ayuda a Lumi, una pequeña estrella caída, a volver al cielo. Rebota sola: guíala con las flechas, A y D o los botones táctiles. Sube por plataformas firmes, móviles y de cristal, y no te quedes atrás: la pantalla sube y caer termina la partida. |

El filtro de categorías de `/games` se arma solo a partir de `GAMES`.

### Medidas

| Elemento             | Valor                                              |
| -------------------- | -------------------------------------------------- |
| Área lógica          | 800×600                                            |
| Campo de juego       | 480×600, de x = 160 a x = 640                      |
| Marco                | Dos líneas verticales de 2 px en x = 159 y x = 641 |
| Lumi                 | Estrella de 30×29 px                               |
| Medio ancho de apoyo | 11 px a cada lado de su centro                     |
| Plataforma           | 12 px de alto; el ancho depende de la zona         |
| Suelo inicial        | 480 px de ancho, en altitud 0                      |
| Cámara inicial       | −100 (el suelo se ve en y = 500)                   |

**Coordenadas.** `x` va de 0 a 480 dentro del campo. La **altitud** crece hacia arriba. La altitud de Lumi es la de sus **pies**; la de una plataforma, la de su borde superior. La **cámara** es la altitud del borde inferior de la pantalla. En el canvas: `sx = 160 + x`, `sy = 600 − (altitud − cámara)`.

### Reglas y constantes

| Regla                       | Valor                                                               |
| --------------------------- | ------------------------------------------------------------------- |
| Paso de física              | Fijo, 1/120 s, con acumulador que conserva el resto                 |
| Gravedad                    | 1.400 px/s²                                                         |
| Velocidad de rebote         | 700 px/s hacia arriba (sube 175 px en 0,5 s)                        |
| Caída máxima                | 900 px/s                                                            |
| Velocidad horizontal máxima | 340 px/s                                                            |
| Aceleración y frenado       | 2.600 px/s²                                                         |
| Bordes laterales            | Se atraviesan: `x` se toma módulo 480                               |
| Posición inicial            | `x` = 240, pies en 0, con 700 px/s hacia arriba                     |
| Cámara                      | `max(cámara + v × paso, pies − 300)`; nunca baja                    |
| Velocidad propia de cámara  | `v = 10 + 2 × (zona − 1)` px/s, desde el inicio y sin tope          |
| Zona                        | `floor(altitud máxima / 2000) + 1`                                  |
| Fin                         | El borde superior de Lumi (pies + 29) queda por debajo de la cámara |
| Espera al terminar          | 1,2 s con todo detenido y atenuado, antes de `onGameOver`           |

**Zonas.** Para generar una plataforma se usa la zona de la altitud del enlace anterior.

| Zona     | Desde (px) | Separación (px) | Ancho (px) | Deriva | Cristal | Velocidad de deriva |
| -------- | ---------- | --------------- | ---------- | ------ | ------- | ------------------- |
| 1        | 0          | 60 a 90         | 80         | 0 %    | 0 %     | —                   |
| 2        | 2.000      | 70 a 100        | 76         | 10 %   | 10 %    | 60 px/s             |
| 3        | 4.000      | 80 a 115        | 72         | 20 %   | 15 %    | 70 px/s             |
| 4 y 5    | 6.000      | 90 a 125        | 68         | 25 %   | 20 %    | 85 px/s             |
| 6 y 7    | 10.000     | 100 a 135       | 64         | 30 %   | 25 %    | 100 px/s            |
| 8 y 9    | 14.000     | 110 a 145       | 60         | 35 %   | 30 %    | 115 px/s            |
| 10 y más | 18.000     | 120 a 150       | 56         | 40 %   | 35 %    | 130 px/s            |

Cámara: 10 px/s en la zona 1, 28 en la 10, 108 en la 50 y 350 en la 171.

**Tipos de plataforma.**

| Tipo    | Efecto                                                                                                    |
| ------- | --------------------------------------------------------------------------------------------------------- |
| Suelo   | Rebota. Solo al inicio                                                                                    |
| Firme   | Rebota. Fija                                                                                              |
| Deriva  | Rebota. Se mueve en horizontal y se refleja en los bordes del campo, sin atravesarlos. No arrastra a Lumi |
| Cristal | No rebota: al pisarla se rompe y Lumi sigue cayendo                                                       |

**Generación.** El suelo y las plataformas firmes y de deriva forman una cadena de **enlaces**: cada uno se alcanza desde el anterior. Las de cristal son señuelos fuera de la cadena. Para cada enlace nuevo, con `w` = ancho de la zona:

1. Separación: entero al azar entre el mínimo y el máximo. Altitud = anterior + separación.
2. Tipo: deriva con la probabilidad de la zona; si no, firme.
3. Centro en `x`: si el anterior es el suelo, al azar entre `w/2` y `480 − w/2`. Si no, el centro del anterior más un desvío al azar entre `−(180 − w/2)` y `+(180 − w/2)`, módulo 480 y limitado a `[w/2, 480 − w/2]`.
4. Una deriva empieza hacia un lado al azar.
5. Con la probabilidad de la zona, un cristal en altitud `anterior + round(separación / 2)`, con centro al azar entre `w/2` y `480 − w/2`, a 90 px o más (distancia envuelta) de los centros de los dos enlaces (del suelo no se mide). Se prueban 10 posiciones; si ninguna sirve, no hay cristal.

La **distancia envuelta** entre dos `x` es `min(|dx|, 480 − |dx|)`. Se generan enlaces mientras el último esté por debajo de `cámara + 800`. Toda plataforma se elimina cuando su altitud queda por debajo de la cámara.

Con separación de 150 px o menos y centros a 180 px o menos, entre dos plataformas fijas el enlace siguiente se alcanza desde el centro de la anterior, incluso si Lumi llega a él yendo a toda velocidad hacia el lado contrario.

**Orden de cada paso de física.**

1. La velocidad horizontal se acerca a la deseada (−340, 0 o 340) en `2600 × paso`, y `x` avanza.
2. Se mueven las plataformas de deriva.
3. `vy` nueva = `max(vy − 1400 × paso, −900)`. Los pies avanzan `(vy + vy nueva) / 2 × paso`.
4. Si la `vy` nueva es 0 o negativa, se revisan las plataformas cuya altitud quedó entre los pies nuevos y los anteriores, con ambos extremos incluidos, de la más alta a la más baja. Hay apoyo si la distancia envuelta entre centros es `ancho/2 + 11` o menos. Un cristal se rompe y se sigue con la siguiente. En cualquier otra, los pies quedan en su altitud, `vy` pasa a 700 y se deja de revisar. El suelo cubre todo el ancho.
5. Se actualiza la cámara.
6. Se actualizan la altitud máxima, los puntos y la zona.
7. Se generan y eliminan plataformas.
8. Se comprueba el fin.

### Puntuación

| Evento | Puntos                                           |
| ------ | ------------------------------------------------ |
| Altura | `floor(altitud máxima / 10)`: 1 punto cada 10 px |

Volver a bajar no resta. El primer rebote deja la puntuación en 17 o más.

### Controles

| Tecla   | Acción            |
| ------- | ----------------- |
| `←` `→` | Mover             |
| `A` `D` | Mover             |
| `P`     | Pausar y reanudar |

Se mantienen pulsadas. Con las dos direcciones a la vez manda la última pulsada; al soltarla sigue la otra. `A` y `D` se detectan por posición física (`e.code`). `P` es del reproductor; el motor no la escucha. La pantalla de inicio muestra las tres filas.

### Controles táctiles

`type: "buttons"`, solo con cruceta. Las acciones son las mismas que usa el teclado.

| `slot`  | `action` | `text` | `label`              | Al mantener    |
| ------- | -------- | ------ | -------------------- | -------------- |
| `left`  | `left`   | ←      | Mover a la izquierda | Sigue moviendo |
| `right` | `right`  | →      | Mover a la derecha   | Sigue moviendo |

`hints` de la pantalla de inicio:

| Teclas | Acción       |
| ------ | ------------ |
| `← →`  | Mover a Lumi |

### Colores

Fijos en `games/salto-estelar/constants.ts` porque el canvas no resuelve variables CSS:

| Elemento              | Color                   |
| --------------------- | ----------------------- |
| Fondo                 | `#000000`               |
| Estrellas de fondo    | `#6f8a99`               |
| Marco del campo       | `#24505a`               |
| Suelo                 | `#00ff88`               |
| Plataforma firme      | `#00f5ff`               |
| Plataforma de deriva  | `#b48aff`               |
| Plataforma de cristal | `#d8e4ee`, opacidad 0,7 |
| Lumi                  | `#f5ff00`               |
| Ojos de Lumi          | `#0a0a0f`               |

### Dibujo

Primitivas de canvas, sin imágenes. Brillo con un trazo ancho translúcido, sin `shadowBlur`.

- **Fondo.** 80 estrellas de 2×2 px en posiciones al azar de todo el canvas, fijadas en `create`. Bajan al 20 % del avance de la cámara y vuelven a entrar por arriba. Los laterales solo tienen estrellas y marco.
- **Lumi.** Estrella de 5 puntas, radio exterior 16 y radio interior 8, con una punta arriba y el centro 13 px sobre los pies. Dos ojos de 4×6 px, centrados a 4 px a cada lado y desplazados 2 px hacia donde se mueve. Durante 100 ms tras rebotar se aplasta: 1,2 de ancho y 0,8 de alto, apoyada en los pies.
- **Bordes.** A menos de 16 px de un lado, Lumi se dibuja también en el lado opuesto. El dibujo del mundo se recorta al campo.
- **Firme.** Rectángulo de `w`×12 px con esquinas de 6 px.
- **Deriva.** Como la firme, con dos triángulos `#0a0a0f` de 6 px que apuntan a los lados.
- **Cristal.** Contorno de 2 px, relleno con opacidad 0,15 y una grieta en zigzag. Al romperse, 4 trozos caen y se desvanecen en 0,3 s.
- **Suelo.** Barra de 480×12 px.
- **Fin.** Rectángulo negro con opacidad 0,6 sobre todo el canvas.

El canvas no dibuja texto en esta etapa.

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- `dt` se limita a 50 ms.
- Todo el estado vive dentro de `create`.

## Plan de implementación

1. Tras `npm install`, leer en `node_modules/next/dist/docs/` las guías de carga diferida y de conservación del estado de la interfaz. Repasar `games/types.ts` y `games/asteroids/`.
2. Agregar `salto-estelar` a `GameId` y a `GAMES` en `lib/games.ts`. Aparece como PRÓXIMAMENTE, sin vista previa.
3. Crear `games/salto-estelar/constants.ts` y `games/salto-estelar/world.ts`: medidas, física, colores, la tabla de zonas, la velocidad de cámara y la generación. Los módulos no guardan estado.
4. Crear `games/salto-estelar/draw.ts` según "Dibujo".
5. Crear `games/salto-estelar/engine.ts`:
   - Estados: sin partida, jugando y final.
   - Reglas: pasos de física en el orden indicado, rebotes, cámara, puntos, zonas y fin.
   - Teclado: `keydown` y `keyup` en `window`, solo durante la partida, con `preventDefault` en las teclas del juego y en `↑`, `↓` y `ESPACIO` para que no desplacen la página. Ignorar `e.repeat`, las combinaciones con Ctrl, Alt o Meta, y ESPACIO con el foco en un botón o enlace.
   - `press` y `release` comparten la lógica del teclado. `press` se ignora sin una partida en curso y con acciones desconocidas.
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida, tras la espera final.
   - `pause` detiene el bucle, quita los listeners y vacía las teclas. `resume` reinicia la marca de tiempo y conserva el acumulador.
   - `destroy` hace lo mismo que `pause`, descarta la partida y es idempotente.
6. Crear `games/salto-estelar/index.ts` con el `GameModule`, incluidos `controls` y `touch`. Todavía sin registrar.
7. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('salto-estelar', 'Salto Estelar', 100000);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_salto_estelar`. Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/`, en un archivo llamado con esa versión seguida de `_add_salto_estelar.sql`. No cambia el esquema: no se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila, guardar puntuaciones falla.

8. Registrar en `games/registry.ts`: `"salto-estelar": () => import("@/games/salto-estelar").then((m) => m.saltoEstelar)`.
9. En `CLAUDE.md`, agregar Salto Estelar a la lista de jugables.
10. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil en vertical y en horizontal.

## Criterios de aceptación

**Partida**

- [ ] `/juegos/salto-estelar/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en 0 puntos y nivel 1, sin VIDAS.
- [ ] Las teclas del juego, las flechas verticales y ESPACIO no desplazan la página.
- [ ] El canvas no muestra puntuación, nivel ni GAME OVER.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida, incluidas la cámara y las plataformas.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Una tecla mantenida al pausar no sigue activa al reanudar.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida desde el suelo, en zona 1 y con el HUD reiniciado.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas del juego funcionan con normalidad en las demás páginas.

**Salto y movimiento**

- [ ] Lumi rebota sola desde el suelo y sube 175 px, con la misma altura a 60 Hz y a 144 Hz.
- [ ] Las flechas y A y D la mueven; alcanza 340 px/s y frena al soltar.
- [ ] Con izquierda y derecha a la vez manda la última pulsada.
- [ ] Al salir por un lado entra por el otro, y se ve en ambos mientras cruza.
- [ ] Al subir atraviesa las plataformas; solo rebota al caer sobre ellas.
- [ ] Con `dt` de 50 ms y caída máxima no atraviesa ninguna plataforma.

**Plataformas y cámara**

- [ ] La plataforma de deriva se mueve, se refleja en los bordes y rebota.
- [ ] La de cristal se rompe al pisarla, sin rebote.
- [ ] En la zona 1 no hay deriva ni cristal; desde la zona 2 aparecen.
- [ ] En 10.000 enlaces generados, la separación nunca supera 150 px ni la distancia envuelta entre centros (salvo desde el suelo) 180 px. Se verifica con una comprobación temporal que no queda en el código.
- [ ] Los anchos, separaciones, porcentajes y velocidades de deriva coinciden con la tabla de zonas.
- [ ] La cámara sigue a Lumi hacia arriba y nunca baja.
- [ ] La cámara avanza sola a 10 px/s en la zona 1 y a 28 px/s en la 10.
- [ ] Sin tocar ningún control, la partida termina sola.

**Puntos y fin**

- [ ] Cada 10 px de altura máxima suman 1 punto; bajar no resta.
- [ ] El HUD pasa a nivel 2 al llegar a 2.000 px de altura.
- [ ] Caer bajo el borde inferior detiene todo 1,2 s, atenuado y sin aceptar entrada, y después abre el modal.

**Controles táctiles**

- [ ] En un dispositivo táctil, la pantalla de inicio muestra las instrucciones táctiles y no aparece "ESTE JUEGO REQUIERE TECLADO".
- [ ] Los botones ← y → mueven a Lumi mientras se mantienen, en vertical y en horizontal.
- [ ] Un botón pulsado al pausar no sigue activo al reanudar.
- [ ] Girar el dispositivo durante la partida la pausa sin perder el progreso.

**Ranking**

- [ ] `games` tiene la fila `salto-estelar` con `max_score` 100000.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `salto-estelar`.
- [ ] Como invitado, la marca queda en `av:v1:scores:salto-estelar` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/salto-estelar` y en `/salon-de-la-fama?juego=salto-estelar`.
- [ ] Una puntuación mayor que 100000 es rechazada por la base.

**Plataforma**

- [ ] `/games` muestra Salto Estelar con JUGAR, sin PRÓXIMAMENTE, y con el filtro Plataformas.
- [ ] Asteroids, Tetris, Arkanoid, Snake y Turno Nocturno se siguen jugando y guardando igual que antes.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** juego original dentro del género de salto vertical. Solo se toman mecánicas genéricas: rebote automático, plataformas, cámara que sube y caída como fin.
- **No:** copiar de Doodle Jump ni de otro juego comercial. Nombre, personaje, arte, disposición de plataformas y, en etapas siguientes, objetos, enemigos y cualquier sonido son propios. No se usa protagonista, estética de cuaderno, monstruos ni nombres ajenos.
- **Sí:** cámara que también sube sola. Sin ella se puede rebotar para siempre en una plataforma.
- **Sí:** velocidad de cámara sin tope. Garantiza el fin y acota `max_score`.
- **Sí:** sin vidas. Una caída termina la partida; el HUD omite VIDAS desde la SPEC 07.
- **Sí:** el cristal es un señuelo fuera de la cadena. Así romperlo nunca deja la partida sin camino.
- **Sí:** puntos solo por altura máxima. Es claro y no se puede acumular rebotando.
- **Sí:** paso de física fijo. La altura del salto no depende del monitor.
- **No:** control por inclinación o arrastre. Los botones usan la misma física que el teclado.
- **No:** sonido ni imágenes.
- **Supuesto:** nombre, personaje, textos, categoría, color e icono de la ficha. El catálogo no tenía el juego ni la categoría.
- **Supuesto:** todos los valores numéricos (física, zonas, cámara, puntos) son diseño propio, porque no hay un original que copiar. No se probaron.
- **Supuesto:** `max_score` de 100.000. Es holgado para las tres etapas; subirlo después exigiría otra migración.

## Riesgos

| Riesgo                                                                      | Mitigación                                                                                                                              |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| La dificultad no se probó                                                   | Todo está en `constants.ts` y `world.ts`. Ajustar antes de guardar marcas reales, sin superar 150 px de separación ni 180 px de desvío. |
| Con deriva, el enlace siguiente puede no estar al alcance en un rebote dado | Se puede rebotar y esperar: la deriva recorre todo el campo. La cámara limita la espera.                                                |
| El género recuerda a juegos comerciales                                     | Identidad propia; revisar el dibujo y los textos antes de publicar.                                                                     |
| Cambiar la física o los puntos deja sin base el cálculo de `max_score`      | Revisarlo y, si hace falta, otra migración.                                                                                             |
| La migración se aplica directo al proyecto remoto                           | Solo inserta una fila, va antes del registro y requiere confirmación.                                                                   |
| Un usuario envía una puntuación falsa pero plausible                        | Aceptado en la SPEC 06.                                                                                                                 |
| La escala de puntos difiere de otros juegos en `top_players`                | Aceptado; ponderar los juegos sería otra spec.                                                                                          |

## Qué **no** entra en esta spec

- Destellos, púlsar, cometa y halo (etapa 02).
- Enemigos y disparo (etapa 03).
- Skins, sonido y música.
- Gamepad, ratón e inclinación.
- Verificación de partidas en el servidor.
- Tests automatizados y multijugador.

Cada uno, si llega, va en su propia spec.
