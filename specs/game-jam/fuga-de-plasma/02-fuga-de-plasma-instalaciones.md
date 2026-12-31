# SPEC fuga-de-plasma/02 — Fuga de Plasma: instalaciones de la estación

> **Estado:** Draft
> **Depende de:** SPEC fuga-de-plasma/01, SPEC 05, SPEC 06, SPEC 11
> **Fecha:** 2026-12-31
> **Objetivo:** Sumar a los sectores cámaras de contención, conductos de un solo sentido y un colector de salida, piezas fijas que el jugador puede aprovechar o rodear.

## Por qué existe esta spec

Con la etapa 01, los sectores solo se diferencian por sus mamparos y la mejor estrategia es siempre alargar el conducto. Esta etapa agrega objetivos dentro del mapa: desvíos que dan tiempo y puntos, pasos que obligan a planear el sentido y un cierre limpio con premio.

## Alcance

**Dentro:**

- Cámara de contención, horizontal o vertical: tramo lento con bonificación.
- Conducto de un solo sentido: solo admite plasma por su entrada.
- Colector de salida: se abre al cumplir la cuota y da una bonificación al recibir el plasma.
- Los sectores 2 a 8 incorporan estas piezas; el sector 1 no cambia.

**Fuera de alcance:**

- Niveles sin fin, doble cola, bordes conectados, niveles de bonificación y editor de sectores: no previstos.
- Sonido, música y partículas: no previstos.
- Skins: las propone el agente `skin-designer`.
- Gamepad, verificación de partidas en el servidor, tests automatizados y multijugador.

## Modelo de datos

### Base de datos

Sin cambios. La fila de `games` y su `max_score` de 700000 se conservan: la cota de las dos etapas es 659.200 (648.000 de la etapa 01 más 14 colectores × 800). Las cámaras y los conductos de un sentido ocupan celdas que en esa cota valían más como cruces.

### Archivos

No se crean archivos. Cambian `sectors.ts`, `constants.ts`, `engine.ts` y `draw.ts` de `games/fuga-de-plasma/`.

### Contrato

Sin cambios en `games/types.ts`, en el `GameModule` ni en el registro.

### Piezas fijas

| Carácter | Pieza                      | Aberturas    | El plasma puede entrar por  |
| -------- | -------------------------- | ------------ | --------------------------- |
| `=`      | Cámara horizontal          | Oeste y este | Cualquiera de las dos       |
| `\|`     | Cámara vertical            | Norte y sur  | Cualquiera de las dos       |
| `E`      | Un sentido, hacia el este  | Oeste y este | Oeste                       |
| `O`      | Un sentido, hacia el oeste | Oeste y este | Este                        |
| `N`      | Un sentido, hacia el norte | Norte y sur  | Sur                         |
| `S`      | Un sentido, hacia el sur   | Norte y sur  | Norte                       |
| `X`      | Colector de salida         | Las cuatro   | Cualquiera, si está abierto |

Todas vienen puestas en el mapa: no se colocan, no se reemplazan y no salen en la cola. El cursor sobre ellas se ve magenta.

### Reglas modificadas

| Regla                           | Etapa 01                        | Etapa 02                                                            |
| ------------------------------- | ------------------------------- | ------------------------------------------------------------------- |
| Contenido de un mapa            | `.`, `#` y válvula              | Además `=`, `\|`, `E`, `O`, `N`, `S` y `X`                          |
| Tiempo de un tramo              | Segundos por tramo del nivel    | Igual; en una cámara, el triple                                     |
| El plasma sigue hacia la vecina | Si tiene abertura y canal vacío | Además, respeta la entrada de un sentido y el colector está abierto |
| Celdas que no admiten piezas    | Mamparo y válvula               | Además, todas las piezas fijas                                      |
| El sector queda sellado         | Fuga con la cuota cumplida      | Igual, o el plasma entra en el colector abierto                     |

**Cámara.** Se llena en 3 tramos de tiempo, pero cuenta como 1 tramo. Al completarse suma, además, 150 puntos. El turbo la acelera igual que al resto, y duplica sus puntos de tramo, no la bonificación.

**Un sentido.** Cuenta como un tramo normal. Si el plasma llega por la salida o por un lado, hay fuga.

**Colector.** Está cerrado mientras `tramos < cuota`: para el plasma es como un mamparo. Se abre en cuanto se completa el tramo número `cuota`, antes de mirar la celda vecina, así que ese mismo tramo puede conectar con él. Abierto, el plasma lo llena desde el borde hasta el centro en medio tramo; no cuenta como tramo. Al llenarse, se suman 800 puntos y los 600 del sector sellado, y sigue la pausa de 2 s. Usarlo es opcional: una fuga con la cuota cumplida sigue sellando el sector.

### Sectores

El nivel sigue usando el sector `((n − 1) mod 8) + 1`. Solo cambian celdas que antes eran libres; mamparos y válvulas quedan donde estaban.

```
1 Muelle        2 Bahía         3 Columnas      4 Partido
..........      ..........      ....v.....      ..........
..........      ..=.......      .......E..      .>......X.
..........      ...#..#...      ..#....#..      ..........
..>.......      ..........      ..#.=..#..      ####..####
..........      .......|..      ..#....#..      ....|.....
..........      ...#..#...      ..#....#..      ..........
..........      .X.....<..      ..........      ..=....O..
..........      ..........      .X........      ..........

5 Anillo        6 Escalera      7 Rejilla       8 Núcleo
X.........      .......X..      .....|....      ##......##
..........      >.........      .#..#..#..      #...=....#
..###.##..      ..##......      X.........      ....##....
..#.=..#..      ....##..|.      ...#..#..<      ...#.v#...
..#....#..      ......##..      ..S.......      .E.#..#.O.
..##.###..      .=......##      .#..#..#..      ..........
.N........      ....O.....      .......=..      #...##...#
....^.....      ..........      ...#..#...      ##..X...##
```

| Sector | Cámaras | Un sentido | Colector | Piezas fijas | Celdas libres |
| ------ | ------- | ---------- | -------- | ------------ | ------------- |
| 1      | 0       | 0          | 0        | 0            | 79            |
| 2      | 2       | 0          | 1        | 3            | 72            |
| 3      | 1       | 1          | 1        | 3            | 68            |
| 4      | 2       | 1          | 1        | 4            | 67            |
| 5      | 1       | 1          | 1        | 3            | 62            |
| 6      | 2       | 1          | 1        | 4            | 67            |
| 7      | 2       | 1          | 1        | 4            | 65            |
| 8      | 1       | 2          | 1        | 4            | 55            |

Ninguna pieza fija ocupa la primera celda del conducto.

### Puntuación

| Evento                               | Etapa 01  | Etapa 02 |
| ------------------------------------ | --------- | -------- |
| Cámara completada (además del tramo) | No existe | 150      |
| Plasma en el colector abierto        | No existe | 800      |

Los demás puntos no cambian.

### Controles

Sin cambios.

### Controles táctiles

Sin cambios: no hay acciones nuevas.

### Colores

| Elemento              | Color     |
| --------------------- | --------- |
| Depósito de la cámara | `#b48aff` |
| Flecha de un sentido  | `#ff9a4a` |
| Colector cerrado      | `#4a5a70` |
| Colector abierto      | `#00ff88` |

### Dibujo

- **Cámara.** Conducto recto con un depósito central de 44×44 px, de esquinas redondeadas. El plasma lo llena de forma proporcional en el sentido de entrada.
- **Un sentido.** Conducto recto con una flecha triangular de 16 px en el centro, hacia el sentido permitido, visible también con plasma.
- **Colector.** Círculo de radio 22 con cuatro brazos hasta los bordes. Cerrado lleva un aspa; abierto, dos anillos concéntricos que parpadean cada 0,4 s. No depende solo del color.

### Convenciones

Sin cambios.

## Plan de implementación

1. Repasar la SPEC fuga-de-plasma/01 y `games/fuga-de-plasma/`.
2. En `sectors.ts`, ampliar la lectura de mapas con los 7 caracteres nuevos, sin cambiar todavía los mapas. El juego sigue igual.
3. En `engine.ts`, agregar las reglas de piezas fijas: no admiten colocación; duración de la cámara; entrada de un sentido; apertura, llenado y cierre de sector del colector; bonificaciones.
4. En `constants.ts` y `draw.ts`, agregar valores, colores y dibujos.
5. En `sectors.ts`, reemplazar los mapas 2 a 8 por los de esta spec.
6. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con teclado, ratón y emulación táctil.

## Criterios de aceptación

**Piezas fijas**

- [ ] Los 8 sectores coinciden con los mapas; el 1 es igual al de la etapa 01.
- [ ] Sobre una pieza fija, colocar no cambia la cola ni los puntos y el cursor se ve magenta.
- [ ] Una cámara tarda el triple que una recta, cuenta como 1 tramo y suma 150 puntos.
- [ ] La cámara admite el plasma por sus dos extremos; por un lado, hay fuga.
- [ ] Un conducto de un sentido deja pasar el plasma en la dirección de su flecha.
- [ ] Llegar a un sentido por su salida o por un lado produce una fuga.
- [ ] El colector se ve cerrado antes de la cuota y abierto en cuanto se cumple.
- [ ] Llegar al colector cerrado produce una fuga y termina la partida.
- [ ] El tramo que completa la cuota puede entrar directamente en el colector.
- [ ] El plasma en el colector abierto suma 800 más 600 y sella el sector.
- [ ] Con la cuota cumplida, una fuga sin usar el colector también sella el sector.

**Regresión**

- [ ] Los criterios de Partida, Cursor, cola y colocación, y Plasma y niveles de la etapa 01 se siguen cumpliendo, salvo los mapas y celdas libres de los sectores 2 a 8.
- [ ] Los criterios de Controles táctiles, Ranking y Plataforma de la etapa 01 se siguen cumpliendo, con `max_score` 700000.

## Decisiones

- **Sí:** piezas fijas en el mapa y no en la cola. Se pueden planear durante la cuenta atrás y la bolsa no cambia.
- **Sí:** colector opcional. Obligatorio podría dejar un nivel sin solución por la cola.
- **Sí:** colector cerrado hasta cumplir la cuota. Evita sellar un sector con un atajo.
- **No:** piezas fijas en el sector 1. Sigue siendo el sector de aprendizaje.
- **No:** acciones nuevas. La botonera de la etapa 01 alcanza.
- **Supuesto:** las piezas, sus valores (150, 800 y triple de tiempo) y su ubicación son diseño propio sin probar.
- **Supuesto:** las piezas aparecen en los niveles 2 a 8 y 10 a 16, según su sector.

## Riesgos

| Riesgo                                                                       | Mitigación                                                                                               |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Las marcas de la etapa 01 dejan de ser comparables: ahora se puede sumar más | Implementar las dos etapas seguidas, antes de difundir el juego. Si ya hay marcas, decidir si se borran. |
| Una pieza fija estorba y vuelve un sector demasiado difícil                  | Los mapas están aislados en `sectors.ts`; probar los niveles 9 a 16 antes de publicar.                   |
| La cámara, lenta, alarga demasiado el nivel                                  | El turbo permite acelerarla.                                                                             |
| El sentido de una pieza se confunde a 320 px                                 | Flecha grande y con color propio.                                                                        |

## Qué **no** entra en esta spec

- Niveles sin fin, doble cola, bordes conectados y editor de sectores.
- Skins, sonido, música y partículas.
- Gamepad.
- Verificación de partidas en el servidor.
- Multijugador.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
