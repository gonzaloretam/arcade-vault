# SPEC 11 — Controles táctiles

> **Estado:** Implemented
> **Depende de:** SPEC 05, SPEC 07, SPEC 08, SPEC 09, SPEC 10
> **Fecha:** 2026-12-23
> **Objetivo:** Permitir jugar los 4 juegos con motor en teléfonos y tablets, con controles táctiles y una vista de partida que aproveche la pantalla.

## Por qué existe esta spec

Los motores solo escuchan el teclado; Arkanoid acepta además el ratón, pero ignora el toque a propósito. En un teléfono, la pantalla de inicio avisa "ESTE JUEGO REQUIERE TECLADO" y la partida no se puede controlar. Además, la barra de navegación, el HUD y el marco CRT dejan poco espacio: en horizontal el juego no entra completo.

## Alcance

**Dentro:**

- Contrato táctil en `games/types.ts`: cada juego declara sus controles y el motor recibe acciones, no teclas.
- Botonera en pantalla para Asteroids, Tetris y Snake.
- Arrastre y toque para Arkanoid.
- Detección automática: los controles aparecen si el puntero principal es táctil.
- Vista compacta durante la partida y la pausa en esos dispositivos, en vertical y en horizontal.
- Pausa automática al girar el dispositivo.
- Instrucciones táctiles en la pantalla de inicio, en lugar de las teclas.
- Modal de fin de partida usable en pantallas bajas y protegido contra toques accidentales.
- `README.md`, `CLAUDE.md`, el skill `/add-game` y el agente `game-jam`: los juegos nuevos incluyen controles táctiles.

**Fuera de alcance (para futuras specs):**

- Vibración.
- API de pantalla completa e instalación como PWA.
- Gestos en Asteroids, Tetris y Snake.
- Botonera configurable: tamaño, posición o modo para zurdos.
- Opción manual para mostrar u ocultar los controles.
- Gamepad.
- Disparo automático al mantener el botón, y cualquier otro cambio de reglas, velocidades o puntos.
- Ranking separado para móviles.
- Controles táctiles de Pac-Man y Space Invaders: van con el motor de cada uno.
- Tests automatizados.

## Modelo de datos

### Base de datos

Sin cambios. Las partidas táctiles y las de teclado comparten ranking. No se guarda ninguna preferencia nueva.

### Archivos

```
games/
  types.ts              TouchSlot, TouchButton, TouchControls; `touch` en GameModule; press, release y drag en GameEngine
  asteroids/            index.ts, engine.ts y entities.ts (teclas mantenidas → acciones)
  tetris/               index.ts y engine.ts
  snake/                index.ts y engine.ts
  arkanoid/             index.ts y engine.ts
components/
  TouchPad.tsx          nuevo: botonera
  TouchDragArea.tsx     nuevo: zona de arrastre
  GameCanvas.tsx        expone press, release y drag
  Player.tsx            vista compacta, controles, pausa al girar, instrucciones
  GameOverModal.tsx     protección contra toques accidentales
lib/
  use-touch-device.ts   nuevo: detección
app/
  globals.css           vista compacta, botonera y modal
README.md, CLAUDE.md
.claude/skills/add-game/SKILL.md y plantilla.md
.claude/agents/game-jam.md
```

### Contrato

En `games/types.ts`:

```ts
/** Posición en la botonera: cruceta a la izquierda, acciones a la derecha. */
export type TouchSlot =
  "up" | "down" | "left" | "right" | "primary" | "secondary";

export type TouchButton = {
  slot: TouchSlot;
  /** Lo que reciben `press` y `release`. */
  action: string;
  /** Símbolo o palabra corta que se ve en el botón. */
  text: string;
  /** Nombre accesible. */
  label: string;
};

export type TouchControls = {
  /** Reemplaza a `controls` en la pantalla de inicio de dispositivos táctiles; mismo formato. */
  hints: { keys: string; action: string }[];
} & (
  | { type: "buttons"; buttons: readonly TouchButton[] }
  /** `tapAction` se envía con `press` y `release` al tocar sin arrastrar. */
  | { type: "drag"; tapAction: string }
);
```

En `GameModule`:

```ts
/** Sin definir: en dispositivos táctiles se avisa que el juego requiere teclado. */
touch?: TouchControls;
```

En `GameEngine`:

```ts
/** Obligatorios si el módulo declara `touch`. Fuera de una partida en curso no hacen nada. */
press?: (action: string) => void;
release?: (action: string) => void;
/** Obligatorio con `type: "drag"`. Desplazamiento horizontal en unidades lógicas del canvas. */
drag?: (dx: number) => void;
```

Reglas para los motores:

- El teclado y `press`/`release` llegan a la misma lógica interna. Cada motor traduce `e.code` a acción con un mapa, como ya hace Tetris con `KEY_ACTIONS`.
- Una acción desconocida se ignora.
- `press` y `drag` se ignoran si el bucle no está corriendo: antes de empezar, en pausa o después de terminar.
- `pause` y `destroy` olvidan las acciones mantenidas, igual que hoy las teclas.
- El comportamiento con teclado y ratón no cambia.

### Controles por juego

| Juego     | `slot`      | `action` | `text` | `label`              | Al mantener              |
| --------- | ----------- | -------- | ------ | -------------------- | ------------------------ |
| Asteroids | `left`      | `left`   | ←      | Girar a la izquierda | Sigue girando            |
| Asteroids | `right`     | `right`  | →      | Girar a la derecha   | Sigue girando            |
| Asteroids | `primary`   | `fire`   | FUEGO  | Disparar             | Un disparo por pulsación |
| Asteroids | `secondary` | `thrust` | ↑      | Propulsar            | Sigue propulsando        |
| Tetris    | `left`      | `left`   | ←      | Mover a la izquierda | Repite, como la tecla    |
| Tetris    | `right`     | `right`  | →      | Mover a la derecha   | Repite, como la tecla    |
| Tetris    | `down`      | `down`   | ↓      | Bajar rápido         | Repite, como la tecla    |
| Tetris    | `primary`   | `rotate` | GIRAR  | Girar                | Un giro por pulsación    |
| Tetris    | `secondary` | `drop`   | CAER   | Caída instantánea    | Una caída por pulsación  |
| Snake     | `up`        | `up`     | ↑      | Girar hacia arriba   | Un giro por pulsación    |
| Snake     | `down`      | `down`   | ↓      | Girar hacia abajo    | Un giro por pulsación    |
| Snake     | `left`      | `left`   | ←      | Girar a la izquierda | Un giro por pulsación    |
| Snake     | `right`     | `right`  | →      | Girar a la derecha   | Un giro por pulsación    |

Arkanoid usa `type: "drag"` con `tapAction: "launch"`. Sus acciones de teclado son `left`, `right` y `launch`.

`hints` de la pantalla de inicio:

| Juego     | Filas                                                                     |
| --------- | ------------------------------------------------------------------------- |
| Asteroids | `← →` Girar · `↑` Propulsar · `FUEGO` Disparar                            |
| Tetris    | `← →` Mover · `↓` Bajar rápido · `GIRAR` Girar · `CAER` Caída instantánea |
| Snake     | `↑ ↓ ← →` Girar                                                           |
| Arkanoid  | `DESLIZAR` Mover la paleta · `TOCAR` Lanzar la pelota                     |

### Detección

En `lib/use-touch-device.ts`:

```ts
/** true si el puntero principal es táctil; false en servidor y durante la hidratación. */
export function useTouchDevice(): boolean;
```

Usa `useSyncExternalStore` sobre `matchMedia("(pointer: coarse)")` y se actualiza si el valor cambia. No se incluye `(hover: none)`, porque algunos teléfonos informan mal ese dato. El teclado funciona siempre, también con los controles visibles.

La media query de `.crt-keyboard-note` se elimina: el aviso lo decide `Player` con este hook y solo aparece si el juego no declara `touch`.

### Botonera

`components/TouchPad.tsx`. Recibe los botones, `disabled`, `onPress` y `onRelease`.

- Dos grupos: cruceta (`up`, `down`, `left`, `right`) y acciones (`primary`, `secondary`). Un grupo sin botones no se dibuja.
- Eventos de puntero, con varios dedos a la vez: se puede girar, propulsar y disparar al mismo tiempo.
- **Cruceta:** deslizar el dedo de un botón a otro suelta el primero y pulsa el segundo. Salir de todos los botones suelta.
- **Acciones:** el botón queda pulsado hasta levantar el dedo, aunque se deslice fuera. Deslizarse hacia otro botón no lo pulsa: evita una caída instantánea sin querer en Tetris.
- Con dos dedos en el mismo botón, `onRelease` se llama al levantar el último.
- `pointercancel`, `lostpointercapture`, `disabled` y el desmontaje sueltan todo lo pulsado.
- Son `<button type="button" tabIndex={-1}>` con `aria-label`. `pointerdown` usa `preventDefault`, así el foco queda en el canvas.
- Sin menú contextual, selección de texto ni resaltado del navegador al mantener pulsado.

| Regla                  | Valor                                                    |
| ---------------------- | -------------------------------------------------------- |
| Lado de un botón       | Entre 44 y 72 px, según el espacio                       |
| Separación de acciones | 12 px como mínimo                                        |
| `primary`              | Abajo a la derecha, en `--mg`                            |
| `secondary`            | Arriba y a la izquierda de `primary`, en `--ye`          |
| Cruceta                | 3×3 celdas sin huecos entre botones contiguos, en `--cy` |
| Pulsado                | Fondo del color del botón y texto `#000`                 |
| Deshabilitado          | Opacidad 0.5                                             |

### Arrastre

`components/TouchDragArea.tsx`. Recibe `disabled`, `onDrag(dx)` y `onTap`.

- La zona cubre toda la vista compacta menos el HUD: el canvas y el espacio alrededor. Así el dedo no tiene que tapar la paleta.
- El movimiento es relativo: la paleta se desplaza lo mismo que el dedo y no salta hacia él. `dx = píxeles × WIDTH / ancho visible del canvas`.
- Arrastra el primer dedo; los demás no mueven la paleta.
- Un toque, de cualquier dedo, dura menos de 250 ms y se mueve menos de 10 px. Se puede lanzar tocando con el otro pulgar.
- Al tocar se llama a `press("launch")` y enseguida a `release("launch")`.
- El motor mueve la paleta con `movePaddle(paddleX + dx)`, que ya la limita al tablero. Se mantiene el descarte de `pointerType === "touch"` en sus listeners: el toque entra solo por el contrato.
- En vertical, bajo el canvas se lee `← DESLIZA →`. En horizontal no se muestra texto.

### Vista compacta

Activa si el dispositivo es táctil, el módulo declara `touch` y la fase es `playing` o `paused`. En las demás fases se ve la página normal.

`Player` envuelve siempre el HUD y el monitor en el mismo `<div className="player">` y solo cambia un atributo, `data-compact`. El canvas no cambia de lugar en el árbol: no se vuelve a montar ni se pierde la partida.

- `position: fixed` sobre toda la ventana, con `z-index: 40` y alto `100dvh`. Cubre la barra de navegación.
- Respeta `env(safe-area-inset-*)`.
- `touch-action: none` y `overscroll-behavior: none`; el `body` no se desplaza mientras está activa. Se restaura al salir, también si Next oculta la página.
- El marco CRT queda en un borde de 2 px, sin relleno. El canvas mantiene 4:3 y se ve completo.
- El HUD muestra PUNTUACIÓN, VIDAS si corresponde, NIVEL y el botón PAUSA, en una fila. No muestra JUGADOR, SALIR ni el selector de skins.
- La capa de pausa suma, solo en vista compacta, SALIR y, si el juego tiene skins, el selector. REANUDAR sigue primero.

| Orientación | Distribución                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| Vertical    | HUD arriba, canvas a todo el ancho y botonera debajo, con 140 px de alto como mínimo. Si solo hay cruceta, va centrada.   |
| Horizontal  | HUD arriba, de 36 px; canvas al centro; cruceta a la izquierda y acciones a la derecha, en columnas de 140 px como mínimo |

Tamaños mínimos soportados de ventana: 320×480 en vertical y 568×250 en horizontal.

### Pausa al girar

Con la vista compacta en `playing`, un cambio en `matchMedia("(orientation: portrait)")` llama a `pause`. Se sigue con REANUDAR. En `paused` solo cambia la distribución. En escritorio no pausa.

### Fin de partida

- `GameOverModal` ignora los clics durante los primeros 600 ms (`KEY_GUARD_MS`), igual que ya hace con Espacio y Enter: el dedo puede estar pulsando FUEGO donde aparece un botón.
- `.modal` pasa a tener scroll vertical, para llegar a todos los botones en horizontal.

### Convenciones

- El motor no sabe si una acción viene de una tecla o de un botón.
- El reproductor no conoce las acciones de cada juego: las toma de `touch`.
- Los textos de las descripciones de `lib/games.ts` que nombran teclas (Snake y Arkanoid) agregan la opción táctil.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/` `preserving-ui-state.md`. Repasar `games/types.ts`, los 4 motores, `components/Player.tsx`, `components/GameCanvas.tsx` y `components/GameOverModal.tsx`.
2. Agregar los tipos del contrato en `games/types.ts`. `touch`, `press`, `release` y `drag` son opcionales: ningún juego cambia.
3. Adaptar Asteroids, Tetris y Snake: mapa de tecla a acción donde falte, y `press`/`release` sobre la misma lógica que el teclado. En Asteroids, `HeldKeys` pasa a guardar acciones. Todavía sin declarar `touch`. Comprobar los 3 con teclado.
4. Adaptar Arkanoid: acciones `left`, `right` y `launch`, y `drag`. Comprobarlo con teclado y ratón.
5. Crear `lib/use-touch-device.ts`. En `Player`, usarlo para el aviso de teclado y borrar su media query.
6. Exponer `press`, `release` y `drag` en `GameCanvasHandle`.
7. Envolver el reproductor en `.player` y agregar la vista compacta: estilos, HUD reducido, capa de pausa y bloqueo del scroll. Actualizar también `PlayerFallback` si cambia la estructura. Usar `/frontend-design` con las reglas de esta spec. Sin juegos que declaren `touch`, no se activa.
8. Crear `components/TouchPad.tsx` con sus estilos y mostrarlo en `Player`. En la pantalla de inicio, mostrar `hints` en lugar de `controls` si el dispositivo es táctil y el juego declara `touch`.
9. Declarar `touch` en Snake, después en Tetris y por último en Asteroids, probando cada uno con emulación táctil.
10. Crear `components/TouchDragArea.tsx` y declarar `touch` en Arkanoid.
11. Agregar la pausa al girar, y la protección de clics y el scroll del modal.
12. Actualizar textos y documentación:
    - `lib/games.ts`: descripciones de Snake y Arkanoid.
    - `README.md`: sección "### Controles táctiles" en "Agregar un juego", con el contrato y los dos tipos de control.
    - `CLAUDE.md`: `TouchPad`, `TouchDragArea` y la vista compacta en Arquitectura.
    - `/add-game` y `game-jam`: los controles táctiles dejan de estar fuera de alcance y pasan a ser parte de la spec de cada juego. El gamepad sigue fuera.
13. `npm run lint`, `npm run build` y prueba de los criterios con emulación táctil en 320×480, 390×844, 568×250, 844×390 y 768×1024.
14. Prueba del usuario en un teléfono real, con `npm run build` y `npm start` en la red local. Pedirla y esperar el resultado: la emulación no reproduce los gestos del sistema ni la barra del navegador. Si no hay un iPhone o un Android disponible, informar qué quedó sin probar.

## Criterios de aceptación

**Detección**

- [ ] En un dispositivo táctil, la pantalla de inicio de los 4 juegos muestra las instrucciones táctiles y no aparece "ESTE JUEGO REQUIERE TECLADO".
- [ ] En escritorio con ratón no aparecen la botonera, la zona de arrastre ni la vista compacta, y la página se ve igual que antes.
- [ ] Con un teclado conectado a un dispositivo táctil, las teclas siguen funcionando.

**Vista compacta**

- [ ] Al tocar JUGAR, el reproductor cubre toda la ventana y no se ve la barra de navegación.
- [ ] En 320×480, 390×844, 568×250, 844×390 y 768×1024 el canvas se ve completo, en 4:3, y ningún control queda tapado o fuera de la ventana.
- [ ] Todos los botones de la botonera miden al menos 44×44 px en esos tamaños.
- [ ] Arrastrar el dedo durante la partida no desplaza, recarga ni amplía la página.
- [ ] Entrar y salir de la vista compacta no reinicia la partida.
- [ ] En pausa se ven REANUDAR y SALIR, y en Asteroids también el selector de skins, que cambia el aspecto al instante.
- [ ] Tras SALIR, tras terminar la partida y al volver con el botón atrás, la página se puede desplazar con normalidad.

**Botonera**

- [ ] En Asteroids se puede girar, propulsar y disparar a la vez con tres dedos.
- [ ] En Asteroids, mantener FUEGO dispara una sola vez.
- [ ] En Tetris, mantener ← o → repite el movimiento con los mismos tiempos que la tecla (170 ms y luego 50 ms).
- [ ] En Tetris, GIRAR y CAER actúan una vez por pulsación, y deslizar el dedo de GIRAR a CAER no suelta la pieza.
- [ ] En Snake, deslizar el dedo de ← a ↑ en la cruceta gira sin levantarlo.
- [ ] Un botón pulsado al pausar no sigue activo al reanudar.
- [ ] Mantener pulsado un botón no abre menús ni selecciona texto.

**Arkanoid**

- [ ] Arrastrar el dedo mueve la paleta la misma distancia que el dedo sobre el canvas, sin saltar hacia él.
- [ ] Arrastrar fuera del canvas, en la zona inferior o en los lados, también mueve la paleta.
- [ ] Un toque corto lanza la pelota; un arrastre no la lanza.
- [ ] Se puede lanzar con un segundo dedo mientras el primero arrastra.

**Giro**

- [ ] Girar el dispositivo durante la partida la pausa, sin perder puntos, vidas ni nivel.
- [ ] Después de girar, REANUDAR continúa la partida con la nueva distribución.
- [ ] Girarlo en pausa no reanuda la partida.

**Fin de partida**

- [ ] Los toques en los primeros 600 ms no activan ningún botón del modal.
- [ ] En 568×250 se puede llegar a todos los botones del modal, y guardar la puntuación funciona con sesión y como invitado.

**Plataforma**

- [ ] Los 4 juegos se controlan igual que antes con teclado, y Arkanoid también con ratón.
- [ ] No cambian velocidades, tiempos, puntos ni `max_score`, y no hay migraciones nuevas.
- [ ] Los sonidos de Arkanoid se escuchan en un dispositivo táctil.
- [ ] `README.md`, `CLAUDE.md`, `/add-game` y `game-jam` describen los controles táctiles como parte de un juego nuevo.
- [ ] No hay errores de consola ni de hidratación.
- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] El usuario probó los 4 juegos en un teléfono real, en vertical y en horizontal.

## Decisiones

- **Sí:** botones en pantalla, fuera del canvas. Se entienden sin tutorial, no tapan el juego y sirven para juegos futuros.
- **No:** gestos en Asteroids, Tetris y Snake. Asteroids necesita tres acciones simultáneas, y mantener dos sistemas duplica las pruebas.
- **Sí:** arrastrar y tocar en Arkanoid. Es el equivalente del ratón, más preciso que dos botones.
- **Sí:** vertical y horizontal, con distribuciones distintas.
- **Sí:** detección automática por puntero principal. Una laptop con pantalla táctil conserva la vista de escritorio.
- **Sí:** vista compacta sin la API de pantalla completa, que en iPhone no es fiable.
- **Sí:** contrato con `press` y `release`. Simular teclas ataría la botonera a códigos de teclado.
- **Sí:** pausar al girar. Los botones cambian de lugar y se perdería una vida.
- **No:** vibración. Safari en iPhone no la permite desde la web.
- **Supuesto:** `touch` es opcional. Pac-Man ya tiene specs que dejan fuera lo táctil; sin él, el juego funciona y avisa que requiere teclado.
- **Supuesto:** en vista compacta, SALIR y el selector de skins están solo en la pausa. Ahorra espacio y evita salir por un toque accidental.
- **Supuesto:** el arrastre de Arkanoid es relativo y vale en toda la pantalla. Con movimiento absoluto el dedo taparía la paleta y la pelota.
- **Supuesto:** la cruceta permite deslizar entre botones y las acciones no. Agiliza los giros en Snake sin provocar caídas en Tetris.
- **Supuesto:** FUEGO no dispara de forma continua. Se conserva la regla del teclado y el ranking sigue siendo comparable.

## Riesgos

| Riesgo                                                                   | Mitigación                                                                                                                |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Los gestos del sistema, como volver atrás desde el borde, no se bloquean | Márgenes seguros y botones separados del borde. Si la página pierde el foco o se oculta, la partida se pausa.             |
| Un botón queda pulsado si el navegador cancela el toque                  | Se suelta con `pointercancel`, `lostpointercapture`, `disabled` y al desmontar, y el motor olvida las acciones al pausar. |
| Cambiar la entrada de los 4 motores rompe el teclado                     | Los pasos 3 y 4 se comprueban con teclado y ratón antes de agregar la interfaz.                                           |
| La barra del navegador cambia el alto visible                            | Alto en `100dvh` y prueba en un teléfono real en el paso 14.                                                              |
| El scroll queda bloqueado al navegar, porque Next oculta la página       | El bloqueo se quita en el cleanup del efecto; hay un criterio para SALIR y para el botón atrás.                           |
| El texto dentro del canvas se lee pequeño a 320 px                       | El canvas usa todo el ancho. La puntuación y el nivel están en el HUD, fuera del canvas.                                  |
| Jugar con pantalla táctil es más difícil o más fácil que con teclado     | Diferencia aceptada: las reglas y los puntos son los mismos.                                                              |

## Qué **no** entra en esta spec

- Vibración.
- Pantalla completa y PWA.
- Gestos en Asteroids, Tetris y Snake.
- Botonera configurable u opción manual para mostrarla.
- Gamepad.
- Cambios de reglas o ranking separado.
- Controles de Pac-Man y Space Invaders.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
