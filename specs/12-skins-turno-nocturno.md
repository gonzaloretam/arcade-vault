# SPEC 12 — Skins de Turno Nocturno

> **Estado:** Draft
> **Depende de:** SPEC 10, SPEC 11, SPEC turno-nocturno/01
> **Fecha:** 2026-12-29
> **Objetivo:** Agregar a Turno Nocturno las skins CLÁSICO, NEON y RETRO, con el sistema de skins que ya existe.

## Por qué existe esta spec

Todo juego con motor debe tener al menos tres skins: `clasico` (el aspecto actual, por defecto), `neon` y `retro`. Turno Nocturno no declara ninguna: sus colores son constantes en `games/turno-nocturno/constants.ts` y hay otro color fijo en `draw.ts`. El contrato, los selectores y la preferencia guardada existen desde la SPEC 10; aquí solo se define el aspecto y cómo lo recibe el motor.

## Alcance

**Dentro:**

- Skins `clasico`, `neon` y `retro` de Turno Nocturno.
- Colores y brillo tomados de la skin activa, sin colores fijos en el motor.
- Cambio de skin en vivo, en partida y en pausa, con `setSkin`.
- Declaración de `skins` en el módulo, que activa los selectores y CAMBIAR SKIN.

**Fuera de alcance (para futuras specs):**

- Skins de otros juegos.
- Cambios en el sistema de skins, los selectores o los estilos de la interfaz.
- Cambios en las formas, las medidas o las animaciones del juego.
- Vista previa de la skin en el selector.
- Sonido.
- Tests automatizados.

## Modelo de datos

### Base de datos

Sin cambios. La skin no se guarda en Supabase ni con la puntuación. El ranking es común a todas las skins y `max_score` sigue en 100000.

### Archivos

```
games/
  turno-nocturno/
    skins.ts          nuevo: tipos, valores de las 3 skins y búsqueda por id
    constants.ts      deja de tener COLORS
    draw.ts           dibuja con la skin recibida
    engine.ts         resuelve la skin, la pasa al dibujo e implementa setSkin
    index.ts          declara `skins`
```

`plants.ts` no cambia: no tiene colores.

### Contrato

Sin cambios en `games/types.ts`. En `games/turno-nocturno/skins.ts`:

```ts
import { DEFAULT_SKIN, type GameSkin } from "@/games/types";

type SkinColor =
  | "background"
  | "floor"
  | "lane"
  | "laneStripes"
  | "pit"
  | "pitGrid"
  | "belt"
  | "beltArrows"
  | "dockOff"
  | "dockOn"
  | "robot"
  | "visor"
  | "tracks"
  | "broken"
  | "package"
  | "packageTape"
  | "cart"
  | "forklift"
  | "train"
  | "platform"
  | "blinkingPlatform"
  | "stationReady"
  | "stationUsed"
  | "batteryHigh"
  | "batteryMedium"
  | "batteryLow"
  | "dimmer";

/** Trazos translúcidos bajo la forma, en orden de dibujo; `scale` multiplica el ancho base del halo. */
export type Glow = readonly { scale: number; alpha: number }[];

export type TurnoNocturnoSkin = GameSkin & {
  colors: Record<SkinColor, string>;
  glow: Glow;
};

/** En el orden del selector: clasico, neon y retro. */
export const SKINS: readonly TurnoNocturnoSkin[];

/** La skin pedida o, si no existe, `clasico`. */
export function getSkin(id?: string): TurnoNocturnoSkin;
```

El `id` de CLÁSICO es `DEFAULT_SKIN`. La estructura es la de `games/asteroids/skins.ts`.

### Preferencia

La maneja el reproductor, sin cambios: clave `av:v1:skin:turno-nocturno`, con el `id` como texto JSON. Un valor inexistente o inválido equivale a `clasico`.

### Colores

Los de `clasico` son los de `COLORS`, sin cambios. `dimmer` es una clave nueva: hoy es un valor fijo en `drawScene`.

| Clave              | Elemento                                                                                                    | `clasico`             | `neon`                  | `retro`               |
| ------------------ | ----------------------------------------------------------------------------------------------------------- | --------------------- | ----------------------- | --------------------- |
| `background`       | Fondo del canvas                                                                                            | `#000000`             | `#10002e`               | `#000000`             |
| `floor`            | Piso, estantería e interior de la barra de batería                                                          | `#1b1b2e`             | `#2b0b66`               | `#0000aa`             |
| `lane`             | Pasillo, fila de muelles, juntas del piso, cabinas y lamas de la persiana                                   | `#12121c`             | `#16043a`               | `#000000`             |
| `laneStripes`      | Franjas de seguridad                                                                                        | `#5a4a1a`             | `#b35900`               | `#aa5500`             |
| `pit`              | Foso y bobinas de las plataformas                                                                           | `#05050c`             | `#050014`               | `#000000`             |
| `pitGrid`          | Rejilla del foso                                                                                            | `#1d1740`             | `#3d16a8`               | `#0000aa`             |
| `belt`             | Cinta                                                                                                       | `#23303a`             | `#06304a`               | `#555555`             |
| `beltArrows`       | Flechas de la cinta                                                                                         | `#4a5a70`             | `#0090b0`               | `#aaaaaa`             |
| `dockOff`          | Persiana de todos los muelles                                                                               | `#2a2a40`             | `#3d1a8a`               | `#555555`             |
| `dockOn`           | Marco y flecha del muelle encendido                                                                         | `#f5ff00`             | `#ffff00`               | `#ffff55`             |
| `robot`            | Cuerpo del robot                                                                                            | `#ff7a59`             | `#ff5a00`               | `#ffffff`             |
| `visor`            | Visor del robot y luz delantera de los vehículos                                                            | `#d8f6ff`             | `#ffffff`               | `#0000aa`             |
| `tracks`           | Orugas, horquillas, enganches del tren, rieles de la estantería y marco de la batería                       | `#4a5a70`             | `#8f7bff`               | `#aaaaaa`             |
| `broken`           | Robot averiado                                                                                              | `#6f8a99`             | `#8c86a8`               | `#aaaaaa`             |
| `package`          | Paquete: sobre el robot, en el tren, en la estantería y en las entregas del turno                           | `#c99a5b`             | `#ffffc0`               | `#aa5500`             |
| `packageTape`      | Cinta de embalar                                                                                            | `#f5e6c8`             | `#7a2bff`               | `#ffffff`             |
| `cart`             | Carro                                                                                                       | `#00f5ff`             | `#00ffff`               | `#00aaaa`             |
| `forklift`         | Montacargas                                                                                                 | `#ffd700`             | `#ffee00`               | `#ffff55`             |
| `train`            | Tren                                                                                                        | `#ff006e`             | `#ff00c8`               | `#ff55ff`             |
| `platform`         | Plataforma estable                                                                                          | `#8b6bff`             | `#7a2bff`               | `#5555ff`             |
| `blinkingPlatform` | Plataforma intermitente                                                                                     | `#00ff88`             | `#00ff40`               | `#00aa00`             |
| `stationReady`     | Estación disponible                                                                                         | `#00ff88`             | `#00ff40`               | `#55ff55`             |
| `stationUsed`      | Estación usada                                                                                              | `#4a5a70`             | `#8c86a8`               | `#aaaaaa`             |
| `batteryHigh`      | Batería con más del 50 %                                                                                    | `#00ff88`             | `#00ff40`               | `#55ff55`             |
| `batteryMedium`    | Batería con más del 25 %                                                                                    | `#f5ff00`             | `#ffff00`               | `#ffff55`             |
| `batteryLow`       | Batería con el 25 % o menos                                                                                 | `#ff006e`             | `#ff0055`               | `#ff5555`             |
| `dimmer`           | Velo sobre la escena al terminar la partida; la opacidad es la misma en las 3 skins y forma parte del color | `rgba(0, 0, 0, 0.55)` | `rgba(16, 0, 46, 0.55)` | `rgba(0, 0, 0, 0.55)` |

### Brillo

| Clave  | `clasico`                     | `neon`                                                      | `retro` |
| ------ | ----------------------------- | ----------------------------------------------------------- | ------- |
| `name` | `CLÁSICO`                     | `NEON`                                                      | `RETRO` |
| `glow` | `[{ scale: 1, alpha: 0.25 }]` | `[{ scale: 1.5, alpha: 0.3 }, { scale: 0.75, alpha: 0.6 }]` | `[]`    |

Los anchos base no cambian. Este es el ancho del halo en píxeles del canvas; la mitad queda fuera de la forma:

| Elemento                                         | Base | `clasico` | `neon`      | `retro`  |
| ------------------------------------------------ | ---- | --------- | ----------- | -------- |
| Robot en pie, vehículos y plataformas encendidas | 6    | 6         | 9 y 4,5     | Sin halo |
| Marco del muelle encendido                       | 8    | 8         | 12 y 6      | Sin halo |
| Marco de la estación disponible                  | 7    | 7         | 10,5 y 5,25 | Sin halo |

Los trazos nítidos (marcos, flechas, bobinas) conservan su grosor en las 3 skins.

Tampoco cambian las opacidades que indican un estado: cajas de la estantería 0,35; plataforma en aviso, 1 y 0,4; plataforma apagada 0,2.

### Intención de cada una

- **CLÁSICO:** el juego tal como está hoy.
- **NEON:** almacén violeta con cintas azules, robot naranja intenso, tren magenta, paquetes claros y doble halo, más ancho y más opaco.
- **RETRO:** paleta CGA de 16 colores, de la que usa 13. Piso azul, pasillos y foso negros, cintas grises, robot blanco y relleno plano, sin halo.

### Contraste

Por la fórmula de WCAG, contra el fondo sobre el que se dibuja cada elemento. El mínimo es 3:1:

| Elemento                                     | `clasico` | `neon` | `retro` |
| -------------------------------------------- | --------- | ------ | ------- |
| Robot sobre piso                             | 6.6       | 5.0    | 13.3    |
| Robot sobre pasillo                          | 7.2       | 6.0    | 21.0    |
| Robot sobre cinta                            | 5.3       | 4.4    | 7.5     |
| Robot averiado, peor caso (cinta)            | 3.7       | 4.0    | 3.2     |
| Carro sobre pasillo                          | 13.7      | 15.1   | 7.3     |
| Montacargas sobre pasillo                    | 13.3      | 15.7   | 19.7    |
| Tren sobre pasillo                           | 4.9       | 5.5    | 8.0     |
| Plataforma estable sobre foso                | 5.5       | 3.6    | 4.1     |
| Plataforma intermitente encendida            | 15.2      | 15.1   | 6.8     |
| Marco y flecha del muelle, sobre la persiana | 12.8      | 11.4   | 7.0     |
| Estación disponible sobre piso               | 12.6      | 11.5   | 10.0    |
| Estación usada sobre piso                    | 2.4       | 4.5    | 5.7     |
| Batería alta sobre su interior               | 12.6      | 11.5   | 10.0    |
| Batería media sobre su interior              | 15.4      | 14.6   | 12.5    |
| Batería baja sobre su interior               | 4.4       | 4.0    | 4.2     |
| Entregas del turno sobre el fondo            | 8.3       | 19.1   | 4.0     |
| Flechas de la cinta                          | 1.9       | 3.7    | 3.2     |

En CLÁSICO, la estación usada y las flechas de la cinta no llegan a 3:1. No se corrigen, porque esa skin conserva los valores actuales. Franjas, rejilla, juntas, cajas de la estantería, persianas y el contorno de una plataforma apagada son adornos o estados inactivos y quedan exentos.

**Elementos superpuestos.** No son fondo del tablero, pero conviene que se separen. Ninguna skin nueva empeora a CLÁSICO:

| Superposición                       | `clasico` | `neon` | `retro` |
| ----------------------------------- | --------- | ------ | ------- |
| Robot sobre plataforma estable      | 1.4       | 1.9    | 5.1     |
| Robot sobre plataforma intermitente | 1.9       | 2.3    | 3.1     |
| Paquete sobre el robot              | 1.0       | 3.0    | 5.2     |
| Cinta de embalar sobre el paquete   | 2.1       | 5.6    | 5.2     |

Donde no se llega a 3:1, el tono, las orugas, el visor y el halo separan al robot de la plataforma.

### Distinción

| Grupo                             | `neon`                                                                               | `retro`                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Robot, carro, montacargas y tren  | Tonos de 21°, 180°, 56° y 313°; la menor separación es de 35° (en CLÁSICO, 38°)      | Blanco, cian, amarillo y magenta; además, cada uno tiene su forma                |
| Plataforma estable e intermitente | Violeta (262°) y verde (135°)                                                        | Azul (240°) y verde (120°)                                                       |
| Robot en pie y averiado           | Naranja con halo y gris sin halo; el averiado tiene el visor partido                 | Blanco y gris, con contraste de 2.3 entre sí; el averiado tiene el visor partido |
| Estación disponible y usada       | Verde con halo y gris sin halo                                                       | Verde y gris                                                                     |
| Muelle encendido y apagado        | El encendido lleva marco y flecha                                                    | El encendido lleva marco y flecha                                                |
| Batería alta, media y baja        | Verde, amarillo y rojo rosado, además del largo de la barra                          | Verde, amarillo y rojo, además del largo de la barra                             |
| Piso, pasillo, foso y cinta       | Violeta medio, violeta oscuro con franjas, casi negro con rejilla y azul con flechas | Azul, negro con franjas, negro con rejilla y gris con flechas                    |

No hacen falta patrones adicionales en RETRO.

### Imágenes

No aplica: Turno Nocturno no usa archivos de imagen.

### Dibujo en el motor

| Archivo        | Elemento                                                                                                                                                                                                              | Cambio                                                                                                                                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `constants.ts` | `COLORS`, su comentario y el título de sección "Colores"                                                                                                                                                              | Se borran; el comentario pasa a `skins.ts`                                                                                                                                                                   |
| `draw.ts`      | `clear`, `drawRow`, `drawFloor`, `drawShelf`, `drawLane`, `drawPit`, `drawBelt`, `drawDock`, `drawStation`, `drawPlatforms`, `drawVehicles`, `drawPackage`, `drawRobot`, `drawBattery`, `drawDeliveries`, `drawScene` | Reciben `skin: TurnoNocturnoSkin` como segundo parámetro, después de `ctx`, y usan `skin.colors` en lugar de `COLORS`                                                                                        |
| `draw.ts`      | `VEHICLES`                                                                                                                                                                                                            | Pasa a `Record<Vehicle, (ctx: Ctx, skin: TurnoNocturnoSkin) => void>`                                                                                                                                        |
| `draw.ts`      | `strokeGlow`                                                                                                                                                                                                          | Recibe `glow` y dibuja un trazo por capa                                                                                                                                                                     |
| `draw.ts`      | `box`                                                                                                                                                                                                                 | El último parámetro pasa de `glow = false` a `glow: Glow = []` y siempre llama a `strokeGlow(ctx, glow, color, 6)`. Donde se pasaba `true` se pasa `skin.glow`; en el robot, `robot.broken ? [] : skin.glow` |
| `draw.ts`      | `drawDock` y `drawStation`                                                                                                                                                                                            | Llaman a `strokeGlow(ctx, skin.glow, …)`, con los mismos anchos (8 y 7) y condiciones                                                                                                                        |
| `draw.ts`      | Velo de `drawScene`                                                                                                                                                                                                   | `"rgba(0, 0, 0, 0.55)"` pasa a `skin.colors.dimmer`                                                                                                                                                          |
| `engine.ts`    | `createEngine`                                                                                                                                                                                                        | Tercer parámetro `skinId?: string`; `let skin = getSkin(skinId)`, que `setSkin` reemplaza                                                                                                                    |
| `engine.ts`    | `clear(ctx)` y `drawScene(ctx, …)`                                                                                                                                                                                    | Pasan a `clear(ctx, skin)` y `drawScene(ctx, skin, …)`                                                                                                                                                       |
| `engine.ts`    | Objeto devuelto                                                                                                                                                                                                       | Agrega `setSkin`                                                                                                                                                                                             |
| `index.ts`     | `turnoNocturno`                                                                                                                                                                                                       | Agrega `skins: SKINS`                                                                                                                                                                                        |

`strokeGlow` queda así:

```ts
function strokeGlow(ctx: Ctx, glow: Glow, color: string, width: number) {
  const alpha = ctx.globalAlpha;
  ctx.strokeStyle = color;
  for (const layer of glow) {
    ctx.globalAlpha = alpha * layer.alpha;
    ctx.lineWidth = width * layer.scale;
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
}
```

Y `setSkin`:

```ts
setSkin(id) {
  skin = getSkin(id);
  // En pausa no hay bucle que muestre el cambio
  if (state === "idle") clear(ctx, skin);
  else draw();
},
```

### Convenciones

- Una skin solo cambia colores y brillo. No cambia formas, medidas, choques, velocidades, tiempos, puntos, controles ni textos.
- El brillo son trazos translúcidos, sin `shadowBlur`.
- Los colores van fijos en `skins.ts` porque el canvas no resuelve variables CSS.
- Las skins son datos de solo lectura; el estado sigue dentro de `create`. `draw.ts` no guarda la skin en una variable del módulo.

## Plan de implementación

1. Repasar `games/types.ts`, `games/asteroids/skins.ts`, `games/asteroids/engine.ts` y la carpeta `games/turno-nocturno/`. Antes de cambiar nada, guardar fuera del repo capturas de una partida en cada una de las 3 plantas y del robot averiado, para comparar en los pasos 3 y 5.
2. Crear `games/turno-nocturno/skins.ts` con los tipos, las 3 skins de las tablas y `getSkin`.
3. Adaptar `constants.ts`, `draw.ts` y `engine.ts` según "Dibujo en el motor". `index.ts` todavía no declara `skins`: el juego usa `clasico` y se ve igual que en las capturas. Comprobarlo en el navegador.
4. Agregar `skins: SKINS` en `games/turno-nocturno/index.ts`. Los selectores y CAMBIAR SKIN aparecen solos.
5. Revisión visual: con cada skin, jugar en las 3 plantas y ver el robot con y sin paquete, sobre las dos plataformas, los tres vehículos, la estación disponible y usada, los tres colores de la batería, el robot averiado y el velo final. Para llegar a las plantas 1 y 2 se puede cambiar de forma temporal `beginShift(1)` por `beginShift(2)` o `beginShift(3)` en `start`, y restaurarlo al terminar; sirve también para las capturas del paso 1. Comparar CLÁSICO con las capturas. Si un color no convence, consultar al usuario antes de cambiarlo y actualizar también esta spec.
6. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil.

## Criterios de aceptación

**Selector y preferencia**

- [ ] `/juegos/turno-nocturno/jugar` muestra CLÁSICO, NEON y RETRO, en ese orden, antes de JUGAR.
- [ ] Sin preferencia guardada, la opción activa es CLÁSICO.
- [ ] Elegir RETRO guarda `"retro"` en `av:v1:skin:turno-nocturno` y sigue activa al recargar.
- [ ] Con `"otra"` o `{}` en esa clave, la opción activa es CLÁSICO y no hay errores.
- [ ] Elegir una skin en Turno Nocturno no cambia la de Asteroids.
- [ ] A 320px de ancho se puede llegar al selector y a JUGAR, y la página no tiene scroll horizontal.

**Partida**

- [ ] JUGAR empieza con la skin elegida.
- [ ] Cambiar la skin en el HUD durante la partida se ve al instante y conserva puntos, robots, nivel, batería, entregas, posición y muelle encendido.
- [ ] Cambiarla en pausa redibuja el cuadro detenido sin reanudar la partida.
- [ ] Después de cambiarla en partida, las teclas siguen moviendo al robot.
- [ ] En un dispositivo táctil, la skin se puede cambiar desde la pausa.
- [ ] JUGAR DE NUEVO empieza otra partida con la misma skin.
- [ ] El modal de fin de partida muestra CAMBIAR SKIN, que lleva a la pantalla de inicio con el HUD en 0 puntos, 3 vidas y nivel 1.

**Skins**

- [ ] `games/turno-nocturno/skins.ts` define las 27 claves de color y `glow` en las 3 skins, con los valores de esta spec.
- [ ] CLÁSICO se ve igual que antes: mismos 26 colores, mismo velo y un solo halo con opacidad 0.25 y los anchos base (6, 8 y 7).
- [ ] En NEON el fondo es violeta oscuro, el robot es naranja, el tren es magenta y el halo es más ancho que en CLÁSICO.
- [ ] En RETRO todas las claves salvo `dimmer` son colores de la paleta CGA y no hay halo.
- [ ] En las 3 skins se distinguen piso, pasillo, foso, cinta, estantería y muelles.
- [ ] En las 3 skins se distinguen la plataforma estable y la intermitente, la estación disponible y la usada, y el robot en pie y el averiado.
- [ ] En las 3 skins se ve si el robot lleva paquete.
- [ ] En las 3 skins, la barra de batería cambia de color al 50 % y al 25 %.
- [ ] En las 3 skins, el aviso de una intermitente parpadea y, apagada, solo queda el contorno.
- [ ] No quedan colores fijos en `constants.ts`, `draw.ts`, `engine.ts`, `plants.ts` ni `index.ts` de `games/turno-nocturno/`, ni referencias a `COLORS`.
- [ ] No se usa `shadowBlur`.

**Jugabilidad y ranking**

- [ ] En `constants.ts` solo se borran `COLORS`, su comentario y el título de su sección; `plants.ts` no cambia.
- [ ] En `engine.ts` solo cambian los imports, el parámetro `skinId`, la variable `skin`, las llamadas de dibujo y `setSkin`.
- [ ] En `draw.ts` no cambian posiciones, medidas, anchos base, opacidades de estado ni tiempos de parpadeo.
- [ ] Con las 3 skins, recoger un paquete al volver suma 20 puntos y entregar suma 100 más 5 por segundo entero de batería.
- [ ] Con sesión, una puntuación obtenida con NEON o RETRO aparece en el mismo ranking que las de CLÁSICO.
- [ ] No hay migraciones nuevas y `max_score` de Turno Nocturno sigue en 100000.
- [ ] Como invitado, la marca se guarda en `av:v1:scores:turno-nocturno`, con el mismo formato que antes.

**Plataforma**

- [ ] Asteroids conserva sus 3 skins; Tetris, Arkanoid y Snake se ven y se juegan igual que antes.
- [ ] Implementar esta spec no modifica archivos fuera de `games/turno-nocturno/`, salvo el estado de la propia spec.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez después de cambiar de skin varias veces.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** reutilizar el sistema de la SPEC 10 sin cambios. El reproductor ya muestra los selectores a todo juego que declare `skins`.
- **Sí:** conservar las 26 claves de `COLORS` y agregar solo `dimmer`. Separar los usos compartidos, como `visor` en las luces de los vehículos, no aporta a estas skins.
- **Sí:** cada función de dibujo recibe la skin. Una variable en `draw.ts` sería estado del módulo, que las convenciones del juego no permiten.
- **Sí:** el halo como lista de capas, igual que en Asteroids. La lista vacía de RETRO no necesita condiciones especiales.
- **No:** `lineScale`. Casi todo son rellenos: el halo y los colores bastan para separar las skins.
- **No:** corregir los contrastes bajos de CLÁSICO. Esa skin debe verse como el juego actual; sería otra spec.
- **No:** quitar en RETRO las opacidades de estado, aunque mezclen tonos fuera de la paleta. Las plataformas en aviso o apagadas deben leerse igual en todas las skins.
- **Supuesto:** RETRO usa CGA de 16 colores y no fósforo. El juego distingue por color dos plataformas, tres vehículos y tres estados de batería; un solo tono no alcanza.
- **Supuesto:** en RETRO el robot es blanco y no coral. El rojo claro de CGA tiene 2.4:1 sobre la cinta gris; el blanco supera 3:1 sobre todas las filas y plataformas.
- **Supuesto:** en RETRO el visor y las luces delanteras son azul oscuro. Sobre un robot blanco, una luz clara no se vería.
- **Supuesto:** en NEON el paquete es amarillo muy claro con cinta violeta, no color cartón. Sobre el robot naranja, el cartón se confundiría y llevar paquete cambia lo que se puede hacer.
- **Supuesto:** en NEON el halo del robot, los vehículos y las plataformas sobresale 4,5 px y no más. Las plataformas miden 32 px en filas de 40: ya sobresale 0,5 px de la fila, y uno más ancho invadiría a la vista la de arriba.

## Riesgos

| Riesgo                                                                         | Mitigación                                                                                                                  |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Los colores se eligieron por cálculo, sin verlos en pantalla                   | Revisión visual de cada skin en el paso 5. Los valores están en un solo archivo.                                            |
| CLÁSICO cambia sin querer al pasar la skin por todo `draw.ts`                  | El paso 3 se comprueba con capturas previas antes de activar el selector.                                                   |
| En NEON, el robot se confunde sobre las plataformas (1.9:1 y 2.3:1)            | Supera a CLÁSICO en ambas (1.4:1 y 1.9:1) y lo separan el tono, las orugas y el halo. Se evalúa en el paso 5.               |
| Una skin da ventaja por verse mejor                                            | No cambian medidas, choques ni tiempos, y los elementos esenciales superan 3:1 sobre su fila en todas. Diferencia aceptada. |
| El halo ancho de NEON hace parecer que un vehículo o una plataforma ocupan más | El relleno sigue marcando la forma real y el halo es translúcido. Se evalúa en el paso 5.                                   |
| NEON dibuja un trazo más por elemento                                          | Son pocas decenas de elementos por cuadro y no se usa `shadowBlur`.                                                         |

## Qué **no** entra en esta spec

- Skins de otros juegos.
- Cambios en el sistema de skins o en la interfaz.
- Correcciones de contraste en CLÁSICO.
- Cambios en las formas o las animaciones.
- Vista previa en el selector.
- Sonido.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
