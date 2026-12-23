# SPEC 10 — Skins: sistema común y skins de Asteroids

> **Estado:** Implemented
> **Depende de:** SPEC 05, SPEC 06
> **Fecha:** 2026-12-23
> **Objetivo:** Permitir elegir el aspecto de un juego antes de la partida o durante ella, con un sistema que sirva para todos los juegos, y agregar a Asteroids las skins CLÁSICO, NEON y RETRO.

## Por qué existe esta spec

Todo juego con motor debe tener al menos tres skins: `clasico` (el aspecto actual, por defecto), `neon` y `retro`. Hoy no existe ninguna ni hay forma de elegirlas: los colores de cada motor son constantes. Esta spec define el contrato, el selector y la preferencia guardada, y los estrena en Asteroids. Los demás juegos se suman después, cada uno con su spec.

## Alcance

**Dentro:**

- Contrato de skins en `games/types.ts`, opcional: un juego sin skins funciona igual que hoy.
- Selector de skin en la pantalla de inicio, usable con teclado.
- Selector de skin en el HUD, disponible también en partida y en pausa, para todo juego que declare `skins`.
- Preferencia por juego en `localStorage`.
- Durante la partida solo el selector del HUD cambia la skin, sin perder el progreso. Cambiar la preferencia en otra pestaña no la altera.
- Botón CAMBIAR SKIN en el modal de fin de partida, solo en juegos con skins.
- Skins `clasico`, `neon` y `retro` de Asteroids.
- Colores y trazo de Asteroids tomados de la skin activa, sin colores fijos en el motor.
- Sección de skins en `README.md`.

**Fuera de alcance (para futuras specs):**

- Skins de Tetris, Arkanoid y Snake.
- Vista previa de la skin en el selector.
- Guardar la skin en la cuenta del usuario o junto con la puntuación.
- Skins de la interfaz: colores del HUD, monitor CRT y páginas.
- Skins que se desbloquean o se compran.
- Sonido.
- Tests automatizados.

## Modelo de datos

### Base de datos

Sin cambios. La skin no se guarda en Supabase ni con la puntuación. El ranking es común a todas las skins y `max_score` de Asteroids no cambia.

### Archivos

```
games/
  types.ts            GameSkin, DEFAULT_SKIN, `skins` y tercer parámetro de `create`
  asteroids/
    skins.ts          nuevo: tipo, valores de las 3 skins y búsqueda por id
    constants.ts      deja de tener COLORS
    entities.ts       dibuja con la skin recibida
    engine.ts         resuelve la skin y la pasa a las entidades
    index.ts          declara `skins`
components/
  SkinPicker.tsx      nuevo: selector
  GameCanvas.tsx      recibe la skin, la pasa a `create` y llama a `setSkin` si cambia
  Player.tsx          elige, fija y muestra la skin
  GameOverModal.tsx   botón CAMBIAR SKIN
lib/
  storage.ts          saveSkin y useSkin
app/
  globals.css         estilos del selector
README.md             sección de skins
```

### Contrato

En `games/types.ts`:

```ts
export type GameSkin = {
  /** Se guarda en localStorage: no cambiarlo después de publicar. */
  id: string;
  /** Texto del selector, en mayúsculas. */
  name: string;
};

/** Skin por defecto de todo juego que declare `skins`. */
export const DEFAULT_SKIN = "clasico";

export type GameModule = {
  width: number;
  height: number;
  /** HUD antes de empezar la partida. */
  initialHud: GameHud;
  /** `keys` separa teclas con espacios: "← →" se muestra como dos teclas. */
  controls: { keys: string; action: string }[];
  /** Al menos `clasico`, `neon` y `retro`. Sin definir: no se muestra el selector. */
  skins?: readonly GameSkin[];
  /** `skinId` solo llega si el módulo declara `skins`. */
  create: (
    canvas: HTMLCanvasElement,
    callbacks: GameCallbacks,
    skinId?: string,
  ) => GameEngine;
};
```

En `GameEngine`:

```ts
/**
 * Obligatorio si el módulo declara `skins`. Cambia el aspecto sin alterar la partida;
 * en pausa, además, redibuja el cuadro actual.
 */
setSkin?: (skinId: string) => void;
```

Los `create` de Tetris, Arkanoid y Snake reciben dos parámetros y siguen siendo válidos: no se modifican.

El motor recibe el `id` y busca sus propios valores. El reproductor nunca conoce los colores de un juego.

### Preferencia

Clave `av:v1:skin:<id>`, con el `id` de la skin como texto JSON. Por ejemplo, `av:v1:skin:asteroids` vale `"retro"`, con comillas.

En `lib/storage.ts`, sobre `readJSON`, `writeRaw` y `subscribe`:

```ts
/** Guarda la skin elegida para un juego. */
export function saveSkin(gameId: GameId, skinId: string): void;

/** Skin guardada; null en servidor, durante la hidratación o si no hay un texto válido. */
export function useSkin(gameId: GameId): string | null;
```

`useSkin` usa `useSyncExternalStore`, igual que `useBest`. Devuelve `null` si el valor leído no es un `string`.

El reproductor compara ese valor con `module.skins`. Si no coincide con ningún `id`, usa `DEFAULT_SKIN`. No corrige ni borra el valor guardado.

### Skin de la partida

Cambiar la skin no recrea el motor: `GameCanvas` llama a `setSkin`. El reproductor distingue la skin elegida de la skin de la partida:

| Fase                           | Skin del motor                                       |
| ------------------------------ | ---------------------------------------------------- |
| `loading`, `ready`, `error`    | La elegida: la preferencia guardada o `DEFAULT_SKIN` |
| `playing`, `paused` y `over`   | La fijada al empezar o la elegida después en el HUD  |
| Cualquiera, en juego sin skins | `undefined`                                          |

```ts
const savedSkin = useSkin(game.id);
const [lockedSkin, setLockedSkin] = useState<string>();
const selectedSkin =
  module?.skins &&
  (module.skins.find((s) => s.id === savedSkin)?.id ?? DEFAULT_SKIN);
const inGame = phase === "playing" || phase === "paused" || phase === "over";
const skinId = inGame ? lockedSkin : selectedSkin;
```

`start` llama a `setLockedSkin(skinId)`. Así JUGAR fija la elegida y JUGAR DE NUEVO conserva la de la partida anterior.

Los dos selectores llaman a `selectSkin`, que guarda la preferencia y, en partida, también llama a `setLockedSkin`. En `playing` devuelve el foco al canvas; en `paused` lo deja en el selector.

### Selector

En la capa de inicio, entre los controles y el aviso de teclado. Son `input` de tipo radio nativos: Tab entra al grupo y las flechas cambian la opción. La elección se guarda y se aplica al instante; no hay botón de confirmar.

```tsx
// components/SkinPicker.tsx
type Props = {
  skins: readonly GameSkin[];
  value: string;
  onChange: (skinId: string) => void;
  /** Enfoca la opción activa al montarse. */
  autoFocus: boolean;
};
```

- Contenedor `<div className="crt-skins" role="radiogroup">`, con `aria-labelledby` apuntando a un `<span>` con el texto SKIN.
- Cada opción es un `<label>` con un `<input type="radio" className="sr-only">` y un `<span>` con el nombre.
- El `name` de los radios y el `id` de la etiqueta salen de `useId`. Next puede conservar en el documento otro reproductor oculto y un nombre fijo mezclaría los dos grupos.
- La opción activa se indica con corchetes, `[CLÁSICO]`, además del relleno.

Estilos en `app/globals.css`, junto a las capas del reproductor:

| Regla                             | Valor                                                                                                                      |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `.crt-skins`                      | `flex` con salto de línea, centrado, `gap: 8px`                                                                            |
| Etiqueta SKIN                     | `--font-pixel`, 9px, `--cy`, `margin-right: 6px`                                                                           |
| Opción                            | `position: relative`, `--font-pixel`, 9px, `--tx`, borde de 2px `--dim`, `padding: 8px 6px`, `cursor: pointer`             |
| Corchetes                         | `::before` con `[` y `::after` con `]`, siempre presentes; `visibility: hidden` si no está activa, para no mover el diseño |
| Opción con el puntero encima      | Borde `--cy`                                                                                                               |
| Opción activa (`:has(:checked)`)  | Fondo y borde `--cy`, texto `#000`, corchetes visibles                                                                     |
| Opción con `:has(:focus-visible)` | `outline: 2px solid var(--ye)` con `outline-offset: 2px`                                                                   |
| `.crt-start`                      | Agrega `overflow-y: auto` y `align-content: safe center`                                                                   |
| Opción a ≤600px                   | 8px, `padding: 6px 4px`; `gap` del grupo de 4px                                                                            |
| Etiqueta SKIN a ≤600px            | Oculta a la vista con las mismas declaraciones que `sr-only`                                                               |

### Selector del HUD

El mismo `SkinPicker`, en una fila propia bajo los datos del HUD y alineado a la izquierda. Aparece en cuanto carga un módulo con `skins`, así que los próximos juegos no necesitan cambios en la interfaz. En `over` está deshabilitado con opacidad 0.5: ahí se usa CAMBIAR SKIN.

Durante la partida se usa con el puntero, porque las flechas son del juego. Con teclado, se pausa primero.

### Fin de partida

- JUGAR DE NUEVO usa la skin de la partida que terminó.
- CAMBIAR SKIN cierra el modal y vuelve a la pantalla de inicio, con el HUD inicial y el foco en la opción activa del selector. Si la puntuación no se guardó, se pierde, igual que con JUGAR DE NUEVO.
- `GameOverModal` recibe `onChangeSkin?: () => void`. El botón, de clase `btn`, va entre JUGAR DE NUEVO y VOLVER AL VAULT y solo existe si llega esa función.

### Skins de Asteroids

En `games/asteroids/skins.ts`:

```ts
export type AsteroidsSkin = GameSkin & {
  colors: {
    background: string;
    ship: string;
    asteroid: string;
    bullet: string;
    flame: string;
    powerUp: string;
  };
  /** Multiplica el grosor base de cada trazo. */
  lineScale: number;
  /** Trazos translúcidos bajo el nítido, en orden de dibujo; `scale` multiplica el grosor base. */
  glow: readonly { scale: number; alpha: number }[];
};

/** En el orden del selector. */
export const SKINS: readonly AsteroidsSkin[];

/** La skin pedida o, si no existe, `clasico`. */
export function getSkin(id?: string): AsteroidsSkin;
```

**Colores.** Los de `clasico` son los de `COLORS`, sin cambios:

| Clave        | Elemento                   | `clasico` | `neon`    | `retro`   |
| ------------ | -------------------------- | --------- | --------- | --------- |
| `background` | Fondo                      | `#000`    | `#10002e` | `#000000` |
| `ship`       | Nave y su explosión        | `#00f5ff` | `#00ffff` | `#c4d4f0` |
| `asteroid`   | Asteroides y sus restos    | `#b48aff` | `#ff3df2` | `#8c9cba` |
| `bullet`     | Balas                      | `#f5ff00` | `#ffff00` | `#ffffff` |
| `flame`      | Llama del propulsor        | `#ff006e` | `#ff5a00` | `#6a7a99` |
| `powerUp`    | Power-up y contador del 3x | `#00ff88` | `#00ff40` | `#ffffff` |

**Trazo:**

| Clave       | `clasico`                     | `neon`                                                   | `retro` |
| ----------- | ----------------------------- | -------------------------------------------------------- | ------- |
| `name`      | `CLÁSICO`                     | `NEON`                                                   | `RETRO` |
| `lineScale` | 1                             | 1.5                                                      | 1       |
| `glow`      | `[{ scale: 4, alpha: 0.25 }]` | `[{ scale: 9, alpha: 0.15 }, { scale: 5, alpha: 0.35 }]` | `[]`    |

Los grosores base no cambian. Este es el resultado en píxeles del canvas; entre paréntesis, los trazos de brillo:

| Elemento                 | Base | `clasico` | `neon`            | `retro` |
| ------------------------ | ---- | --------- | ----------------- | ------- |
| Nave, llama y asteroides | 1.5  | 1.5 (6)   | 2.25 (13.5 y 7.5) | 1.5     |
| Balas y partículas       | 1    | 1 (4)     | 1.5 (9 y 5)       | 1       |
| Marco del power-up       | 2    | 2 (8)     | 3 (18 y 10)       | 2       |

**Intención de cada una:**

- **CLÁSICO:** el juego tal como está hoy.
- **NEON:** fondo violeta oscuro, asteroides magenta, llama naranja, trazo más grueso y doble halo.
- **RETRO:** monitor vectorial de fósforo blanco azulado, con 4 intensidades sobre negro y sin brillo.

**Contraste con el fondo**, por la fórmula de WCAG. El mínimo es 3:1:

| Clave      | `clasico` | `neon` | `retro` |
| ---------- | --------- | ------ | ------- |
| `ship`     | 15.5      | 15.8   | 14.0    |
| `asteroid` | 8.0       | 6.8    | 7.6     |
| `bullet`   | 19.2      | 18.4   | 21.0    |
| `flame`    | 5.5       | 6.3    | 4.9     |
| `powerUp`  | 15.7      | 14.5   | 21.0    |

En NEON, el texto `3x` sobre el halo de su propio marco tiene 4.4:1 en el peor caso.

**Distinción:**

- NEON: los tonos son 180° (nave), 304° (asteroide), 60° (bala), 21° (llama) y 135° (power-up). La menor separación es de 39°; en CLÁSICO es de 30°.
- RETRO: las intensidades vecinas tienen un contraste entre sí de 1.5 (bala y nave), 1.8 (nave y asteroide) y 1.6 (asteroide y llama). Bala y power-up comparten el blanco: se distinguen por tamaño, forma y el texto `3x`.

**Imágenes.** No aplica: Asteroids no usa archivos de imagen.

### Dibujo en el motor

| Archivo        | Elemento                                                       | Cambio                                                                                                                       |
| -------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `constants.ts` | `COLORS` y su comentario                                       | Se borran; el comentario pasa a `skins.ts`                                                                                   |
| `entities.ts`  | `strokeNeon`                                                   | Pasa a llamarse `strokeShape(ctx, skin, color, lineWidth)`: dibuja los trazos de `glow` en orden y después el trazo nítido   |
| `entities.ts`  | `draw` de `Bullet`, `Asteroid`, `PowerUp`, `Ship` y `Particle` | Reciben `(ctx, skin)`. Las 4 primeras toman el color de `skin.colors`; `Particle` guarda la clave (`SkinColor`), no el valor |
| `engine.ts`    | `createEngine`                                                 | Tercer parámetro `skinId?: string`; `let skin = getSkin(skinId)`, que `setSkin` reemplaza                                    |
| `engine.ts`    | `clear`, `draw`, `killShip` y `hitAsteroids`                   | Usan `skin.colors` en lugar de `COLORS`                                                                                      |

`strokeShape` queda así:

```ts
function strokeShape(
  ctx: Ctx,
  { glow, lineScale }: AsteroidsSkin,
  color: string,
  lineWidth: number,
) {
  const alpha = ctx.globalAlpha;
  ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  for (const layer of glow) {
    ctx.globalAlpha = alpha * layer.alpha;
    ctx.lineWidth = lineWidth * layer.scale;
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  ctx.lineWidth = lineWidth * lineScale;
  ctx.stroke();
}
```

### Convenciones

- Una skin solo cambia colores, grosor de trazo y brillo. No cambia radios, choques, velocidades, puntos, controles, textos ni tiempos de parpadeo.
- El brillo son trazos translúcidos, sin `shadowBlur`.
- Los colores van fijos en `skins.ts` porque el canvas no resuelve variables CSS.
- Las skins son datos de solo lectura; el estado sigue dentro de `create`.

## Plan de implementación

1. Leer `node_modules/next/dist/docs/app/guides/preserving-ui-state.md`. Repasar `games/types.ts`, `games/asteroids/`, `components/Player.tsx`, `components/GameCanvas.tsx` y `lib/storage.ts`.
2. Agregar en `games/types.ts` `GameSkin`, `DEFAULT_SKIN`, `skins` y el tercer parámetro de `create`. Ningún juego cambia.
3. Agregar en `lib/storage.ts` `saveSkin` y `useSkin`.
4. Crear `games/asteroids/skins.ts` con las 3 skins de las tablas y `getSkin`. Adaptar `constants.ts`, `entities.ts` y `engine.ts` según "Dibujo en el motor". `index.ts` todavía no declara `skins`: el juego usa `clasico` y se ve igual que antes. Comprobarlo en el navegador.
5. Agregar en `components/GameCanvas.tsx` la prop `skinId?: string`, pasarla como tercer argumento de `create` e incluirla en las dependencias del efecto.
6. Crear `components/SkinPicker.tsx` y sus estilos en `app/globals.css`. Usar `/frontend-design` con la tabla de estilos de esta spec.
7. Adaptar `components/Player.tsx` y `components/GameOverModal.tsx`:
   - Calcular `skinId` como en "Skin de la partida" y pasarlo a `GameCanvas`. `start` lo fija.
   - En la fase `ready`, mostrar `SkinPicker` solo si el módulo declara `skins`. `onChange` llama a `saveSkin`.
   - Guardar en un estado `focusSkins` si el selector debe tomar el foco: empieza en `false`, CAMBIAR SKIN lo pone en `true` y `start` en `false`. Es el `autoFocus` de `SkinPicker`.
   - CAMBIAR SKIN pone el HUD en `null`, `focusSkins` en `true` y la fase en `ready`. Pasar `onChangeSkin` al modal solo si el módulo declara `skins`.
   - Comprobar que los 4 juegos siguen sin selector y sin el botón nuevo.
8. Agregar `skins: SKINS` en `games/asteroids/index.ts`. El selector aparece solo en Asteroids.
9. Agregar en `README.md`, después de la lista "El motor debe:" y antes de "Configuración", una sección "### Skins":
   - Las skins se declaran en `skins` del `GameModule`, con al menos `clasico`, `neon` y `retro`; `clasico` es la de por defecto.
   - El motor recibe el `id` como tercer parámetro de `create` y busca sus valores en `games/<id>/skins.ts`. Ejemplo: `games/asteroids/skins.ts`.
   - Una skin solo cambia el aspecto, nunca la jugabilidad.
   - La preferencia se guarda en `av:v1:skin:<id>`.
10. Agregar el cambio en vivo: `setSkin` en el contrato y en Asteroids, `GameCanvas` sin recrear el motor y `SkinPicker` en el HUD.
11. Revisión visual: jugar una partida con cada skin hasta usar el propulsor, romper un asteroide, recoger un power-up y perder una vida. Comparar CLÁSICO con la versión anterior a la rama. Si un color no convence, consultar al usuario antes de cambiarlo y actualizar también esta spec.
12. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado.

## Criterios de aceptación

**Selector**

- [ ] `/juegos/asteroids/jugar` muestra CLÁSICO, NEON y RETRO, en ese orden, antes de JUGAR.
- [ ] Sin preferencia guardada, la opción activa es CLÁSICO.
- [ ] Con Tab se llega al grupo y con las flechas se cambia de opción.
- [ ] La opción activa muestra corchetes y las demás no.
- [ ] La opción enfocada con teclado tiene un contorno amarillo.
- [ ] Cambiar de opción no mueve el resto de la pantalla de inicio.
- [ ] A 360px y a 320px de ancho se puede llegar al selector y a JUGAR, y la página no tiene scroll horizontal.

**Preferencia**

- [ ] Elegir RETRO guarda `"retro"` en `av:v1:skin:asteroids`.
- [ ] Al recargar la página, la opción elegida sigue activa.
- [ ] Con `"otra"`, `retro` sin comillas o `{}` en esa clave, la opción activa es CLÁSICO y no hay errores.
- [ ] Con `localStorage` bloqueado se puede elegir una skin y jugar con ella hasta recargar.

**Partida**

- [ ] JUGAR empieza con la skin elegida.
- [ ] El HUD de Asteroids muestra el selector, sincronizado con el de la pantalla de inicio.
- [ ] Cambiar la skin en el HUD durante la partida o en pausa se ve al instante, conserva puntos, vidas y nivel, y guarda la preferencia.
- [ ] Después de cambiarla en partida, las teclas siguen controlando la nave.
- [ ] Al terminar la partida, el selector del HUD está deshabilitado.
- [ ] Cambiar la skin en otra pestaña no reinicia ni altera una partida en curso o en pausa.
- [ ] JUGAR DE NUEVO empieza otra partida con la misma skin, aunque la preferencia haya cambiado en otra pestaña.
- [ ] El modal de Asteroids muestra CAMBIAR SKIN, que lleva a la pantalla de inicio con el HUD en 0 puntos, 3 vidas y nivel 1.
- [ ] Después de CAMBIAR SKIN, el foco está en la opción activa.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio con la última skin elegida.

**Skins de Asteroids**

- [ ] CLÁSICO se ve igual que antes: mismos 6 colores, un trazo de brillo de 4 veces el grosor con opacidad 0.25 y otro nítido con el grosor base.
- [ ] `games/asteroids/skins.ts` define las 6 claves de color, `lineScale` y `glow` en las 3 skins, con los valores de esta spec.
- [ ] En NEON el fondo es violeta oscuro, los asteroides son magenta y el halo es más ancho que en CLÁSICO.
- [ ] En RETRO solo se ven blancos y grises azulados sobre negro, sin halo.
- [ ] En las 3 skins, la explosión de la nave y la de un asteroide usan el color de cada uno.
- [ ] En las 3 skins se leen el `3x` del power-up y el contador del disparo triple.
- [ ] No quedan colores fijos en `constants.ts`, `entities.ts`, `engine.ts` ni `index.ts` de `games/asteroids/`, ni referencias a `COLORS` o `strokeNeon`.
- [ ] No se usa `shadowBlur`.

**Jugabilidad y ranking**

- [ ] En `constants.ts` de Asteroids solo se borran `COLORS` y su comentario: radios, velocidades, tiempos y puntos no cambian.
- [ ] Un asteroide grande, mediano o pequeño suma 20, 50 o 100 puntos con las 3 skins.
- [ ] Con sesión, una puntuación obtenida con NEON o RETRO aparece en el mismo ranking que las de CLÁSICO.
- [ ] No hay migraciones nuevas y `max_score` de Asteroids no cambia.
- [ ] Como invitado, la marca se guarda en `av:v1:scores:asteroids`, con el mismo formato que antes.

**Plataforma**

- [ ] Tetris, Arkanoid y Snake no muestran ningún selector ni CAMBIAR SKIN, y se juegan y guardan igual que antes.
- [ ] No hay archivos modificados en `games/tetris/`, `games/arkanoid/` ni `games/snake/`.
- [ ] `README.md` explica cómo declarar skins.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez después de cambiar de skin varias veces.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones

- **Sí:** sistema y skins de Asteroids en una sola spec. Es lo pedido, y permite probar el selector con un juego real, sin código de prueba.
- **Sí:** el motor recibe el `id` y no los colores. Cada juego define sus propias claves y el reproductor no depende de ellas.
- **Sí:** `id` de tipo `string` y no una unión cerrada. Un juego puede tener más skins que las tres obligatorias.
- **Sí:** cambio en vivo desde el HUD con `setSkin`. Recrear el motor descartaría la partida.
- **Sí:** el selector del HUD queda listo para los demás juegos; basta con que declaren `skins` e implementen `setSkin`.
- **Sí:** en partida se ignora la preferencia de otra pestaña. El aspecto no cambia sin que el jugador lo pida.
- **Sí:** radios nativos. Traen el manejo de teclado y la accesibilidad sin código propio.
- **Sí:** estado activo con corchetes además del relleno. No depende solo del color.
- **Supuesto:** se agrega CAMBIAR SKIN al modal. Sin él habría que salir a la página del juego y volver a entrar.
- **Supuesto:** el selector no muestra una vista previa. La skin se ve recién al empezar la partida, pero los nombres orientan; se puede agregar después sin cambiar el contrato del motor.
- **Supuesto:** la etiqueta visible es SKIN y no ASPECTO. Es el término que usa el usuario.
- **Supuesto:** NEON cambia los asteroides de lavanda a magenta y la llama de magenta a naranja. Los colores actuales ya son de estilo neón: saturarlos sin cambiar el tono casi no se notaría.
- **Supuesto:** RETRO usa fósforo blanco azulado. Asteroids fue un juego vectorial en blanco y negro, y así se distingue de las otras dos más que con CGA, que repetiría cyan y magenta.
- **No:** fósforo verde. Es más propio de terminales de texto que de este juego.
- **Sí:** en RETRO, bala y power-up en blanco. Son los elementos más importantes de ver, y su forma y tamaño no se confunden.
- **No:** trazo punteado para el power-up en RETRO. El marco cambia de tamaño en cada cuadro y los puntos se verían temblar.
- **No:** guardar la skin en la cuenta. Es una preferencia menor y exigiría cambiar la base de datos.

## Riesgos

| Riesgo                                                                         | Mitigación                                                                                                          |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Los colores se eligieron por cálculo, sin verlos en pantalla                   | Revisión visual de cada skin en el paso 11. Los valores están en un solo archivo.                                   |
| CLÁSICO cambia sin querer al reescribir el dibujo                              | El paso 4 se comprueba antes de agregar el selector, y el paso 11 lo compara con la versión anterior.               |
| Una skin da ventaja por verse mejor                                            | No cambian tamaños ni choques, y el contraste de los elementos esenciales supera 3:1 en todas. Diferencia aceptada. |
| El halo ancho de NEON hace parecer que el choque es mayor                      | El trazo nítido sigue marcando la forma real y el halo es translúcido. Se evalúa en el paso 11.                     |
| NEON dibuja un trazo más por elemento                                          | Son pocas decenas de elementos y no se usa `shadowBlur`.                                                            |
| La pantalla de inicio no entra completa en móviles                             | Selector compacto a ≤600px y scroll vertical dentro de la capa.                                                     |
| Cambiar el `id` de una skin ya publicada deja preferencias sin correspondencia | Se vuelve a `clasico` sin error; el contrato advierte que no se cambie.                                             |

## Qué **no** entra en esta spec

- Skins de Tetris, Arkanoid y Snake.
- Vista previa en el selector.
- Skin guardada en la cuenta o con la puntuación.
- Skins de la interfaz.
- Desbloqueo o compra de skins.
- Sonido.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
