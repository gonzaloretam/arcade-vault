# SPEC 05 — Asteroids: primer juego jugable

> **Estado:** Implemented
> **Depende de:** SPEC 01, SPEC 04
> **Fecha:** 2026-12-22
> **Objetivo:** Hacer jugable Asteroids en `/juegos/asteroids/jugar`, portando `references/templates/started-games/02-asteroids` a TypeScript sobre una estructura de carpetas por juego que sirva para los siguientes.

## Por qué existe esta spec

El reproductor de la SPEC 01 solo simula partidas. Asteroids ya existe en JavaScript puro, pero usa variables globales, no se puede pausar ni destruir y dibuja su propio marcador. Esta spec lo adapta al reproductor y define el contrato que cumplirán los próximos juegos.

## Alcance

**Dentro:**

- Carpeta `games/` en la raíz, con una subcarpeta por juego, un contrato común y un registro.
- Motor de Asteroids en TypeScript, sin React ni dependencias nuevas.
- Componente de canvas genérico, reutilizable por cualquier juego del registro.
- Pantalla de inicio dentro del monitor CRT: título, controles y botón JUGAR.
- Puntuación, vidas y nivel reales en el HUD de la plataforma.
- Contador del disparo triple dentro del canvas.
- Pausa con el botón, con la tecla P y automática al perder el foco de la ventana o cambiar de pestaña.
- Capa "PAUSA" sobre el juego, con botón REANUDAR.
- Fin de partida con el modal existente: guardar, jugar de nuevo y volver.
- Aspecto neón con la paleta de Arcade Vault.
- Aviso "ESTE JUEGO REQUIERE TECLADO." en dispositivos táctiles.
- Estados de carga y de error al descargar el juego.

**Fuera de alcance (para futuras specs):**

- Los otros 5 juegos; conservan el placeholder y SIMULAR PARTIDA.
- Controles táctiles y gamepad.
- Puntuaciones en Supabase y protección contra trampas.
- Sonido y música.
- Cambios de reglas, dificultad o puntos.
- Disparo continuo al mantener ESPACIO.
- Pantalla completa y resolución adaptada a pantallas de alta densidad.
- Tests automatizados.

## Modelo de datos

No se persiste nada nuevo. Las puntuaciones usan `saveScore` y la clave existente `av:v1:scores:asteroids`.

Estructura de carpetas:

```
games/
  types.ts            contrato común
  registry.ts         id del juego → carga diferida de su módulo
  asteroids/
    index.ts          exporta el GameModule
    engine.ts         bucle, estado, entrada y colisiones
    entities.ts       Ship, Bullet, Asteroid, PowerUp, Particle
    constants.ts      medidas, velocidades, puntos y colores
components/
  GameCanvas.tsx      monta el canvas y gestiona el motor
```

```ts
// games/types.ts
export type GameHud = { score: number; lives: number; level: number };

export type GameCallbacks = {
  onHud: (hud: GameHud) => void; // solo cuando cambia algún valor
  onGameOver: (score: number) => void; // una vez por partida
};

export type GameEngine = {
  start: () => void; // partida nueva; también reinicia
  pause: () => void;
  resume: () => void;
  destroy: () => void; // cancela el frame y quita los listeners; idempotente
};

export type GameModule = {
  width: number;
  height: number;
  controls: { keys: string; action: string }[];
  create: (canvas: HTMLCanvasElement, callbacks: GameCallbacks) => GameEngine;
};
```

```ts
// games/registry.ts — un juego sin entrada sigue mostrando el placeholder
export const GAME_LOADERS: Partial<Record<GameId, () => Promise<GameModule>>>;
```

Fases del reproductor para juegos registrados:

```ts
type Phase = "loading" | "ready" | "playing" | "paused" | "over" | "error";
```

| Fase      | Monitor CRT                                             | Botón PAUSA   |
| --------- | ------------------------------------------------------- | ------------- |
| `loading` | "CARGANDO…"                                             | Deshabilitado |
| `ready`   | Título, controles y JUGAR                               | Deshabilitado |
| `playing` | Juego                                                   | "PAUSA"       |
| `paused`  | Juego congelado, capa "PAUSA" y REANUDAR                | "REANUDAR"    |
| `over`    | Último cuadro y modal FIN DEL JUEGO                     | Deshabilitado |
| `error`   | "NO PUDIMOS CARGAR EL JUEGO." y botón RECARGAR (página) | Deshabilitado |

Controles:

| Tecla     | Acción            |
| --------- | ----------------- |
| `←` `→`   | Girar             |
| `↑`       | Propulsar         |
| `ESPACIO` | Disparar          |
| `P`       | Pausar y reanudar |

Colores, fijos en `games/asteroids/constants.ts` porque el canvas no resuelve variables CSS:

| Elemento                    | Color     | Origen             |
| --------------------------- | --------- | ------------------ |
| Nave y su explosión         | `#00f5ff` | `--cy`             |
| Asteroides y sus partículas | `#b48aff` | Color del catálogo |
| Balas                       | `#f5ff00` | `--ye`             |
| Llama                       | `#ff006e` | `--mg`             |
| Power-up y contador de `3x` | `#00ff88` | `--gr`             |

Convenciones:

- Área lógica fija de 800×600. El CSS existente la escala dentro de `.crt-screen` (4:3).
- Se conservan los valores del original: 3 vidas, puntos 20/50/100, velocidades, radios, invencibilidad de 3 s, power-up y cantidad de asteroides por nivel.
- El freno se calcula por tiempo: `Math.pow(0.987, dt * 60)`. Equivale al original a 60 Hz.
- `dt` se limita a 50 ms, como en el original.
- Todo el estado vive dentro de `create`; ningún módulo guarda estado global mutable.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/`: `lazy-loading.md` y `preserving-ui-state.md`. Con `cacheComponents`, Next oculta las páginas al navegar en vez de desmontarlas.
2. Crear `games/types.ts` y `games/registry.ts` con el registro vacío. Todos los juegos siguen con el placeholder.
3. Crear `games/asteroids/constants.ts` y `games/asteroids/entities.ts`. Portar las clases con tipos, colores neón y freno por tiempo. Las entidades reciben `ctx` y el estado de teclas por parámetro. El brillo se dibuja con un segundo trazo ancho y translúcido, sin `shadowBlur`.
4. Crear `games/asteroids/engine.ts`:
   - Portar niveles, colisiones, división de asteroides, power-up y muerte.
   - Eliminar del canvas el marcador, los iconos de vidas, el texto GAME OVER y el reinicio con ESPACIO.
   - Al perder la última vida, animar la explosión 1,2 s y después llamar a `onGameOver`.
   - Escuchar el teclado en `window` solo durante la partida. Usar `preventDefault` en flechas y ESPACIO para evitar el scroll.
   - Ignorar combinaciones con Ctrl, Alt o Meta, y ESPACIO cuando el foco está en un botón o enlace.
   - Al pausar, detener el bucle y vaciar las teclas. Al reanudar, reiniciar la marca de tiempo.
5. Crear `games/asteroids/index.ts` con el `GameModule`. Todavía sin registrar.
6. Crear `components/GameCanvas.tsx` (cliente). Recibe el módulo y los callbacks, crea el motor en un efecto y lo destruye en su limpieza. Expone `start`, `pause` y `resume` al reproductor. El canvas lleva `aria-label` y `tabIndex={-1}`.
7. Adaptar `components/Player.tsx`:
   - Sin entrada en `GAME_LOADERS`: comportamiento actual sin cambios.
   - Con entrada: cargar el módulo con `import()` y aplicar la tabla de fases.
   - Al iniciar o reanudar, enfocar el canvas con `preventScroll`.
   - Tecla P, ignorando repeticiones, y pausa automática con `blur` de `window` y `visibilitychange`.
   - JUGAR DE NUEVO llama a `start` y pasa directo a `playing`.
   - Al ocultarse la página, volver a `ready` y al HUD inicial con la limpieza de `useLayoutEffect`.
8. Agregar en `app/globals.css` los estilos de las capas de inicio y pausa, la lista de controles y el aviso de teclado, visible con `(hover: none) and (pointer: coarse)`. Diseñar con `/frontend-design`, reutilizando `.crt-placeholder` y `.btn`.
9. Registrar `asteroids` en `games/registry.ts` y probar la partida completa en el navegador.
10. Documentar en `README.md` cómo agregar un juego: crear `games/<id>/`, exportar un `GameModule` y registrarlo.
11. Pasada final: `npm run lint` y `npm run build`.

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/asteroids/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con 4 asteroides grandes y HUD en 0 puntos, 3 vidas y nivel 1.
- [ ] Las flechas giran y propulsan la nave y ESPACIO dispara, sin desplazar la página.
- [ ] Destruir un asteroide grande, mediano o pequeño suma 20, 50 o 100 puntos en el HUD.
- [ ] Un asteroide grande se divide en 2 medianos, uno mediano en 2 pequeños y uno pequeño desaparece.
- [ ] Nave, balas y asteroides que salen por un borde aparecen por el opuesto.
- [ ] Chocar resta una vida en el HUD y la nave reaparece parpadeando a los 2 s.
- [ ] Destruir todos los asteroides sube el nivel a 2 y aparecen 5 grandes.
- [ ] Recoger el power-up dispara 3 balas durante 5 s y muestra el contador en el canvas.
- [ ] El canvas no muestra puntuación, vidas, nivel ni GAME OVER.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida.
- [ ] Tras usar el botón PAUSA y reanudar, ESPACIO dispara y no vuelve a pausar.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola al volver.
- [ ] Una tecla mantenida al pausar no sigue activa al reanudar.
- [ ] Perder la última vida abre el modal con la misma puntuación del HUD.
- [ ] GUARDAR PUNTUACIÓN registra la marca en Asteroids; si entra al top 10, aparece en el detalle y en el Salón de la Fama.
- [ ] JUGAR DE NUEVO inicia otra partida con el HUD reiniciado.
- [ ] Salir a mitad de partida y volver, por enlace o con el botón atrás, muestra la pantalla de inicio.
- [ ] Después de salir, las flechas y ESPACIO funcionan con normalidad en las demás páginas.
- [ ] Con la descarga del módulo bloqueada aparece "NO PUDIMOS CARGAR EL JUEGO." y RECARGAR.
- [ ] Al emular un dispositivo táctil aparece "ESTE JUEGO REQUIERE TECLADO."
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] Los otros 5 juegos conservan el placeholder y SIMULAR PARTIDA funciona.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez.

## Decisiones

- **Sí:** motor TypeScript sobre canvas. Permite tipado, lint y limpieza correcta al salir.
- **No:** iframe. Complica el foco, el teclado y la comunicación con el HUD.
- **Sí:** una carpeta por juego en `games/`. El usuario pidió dejar el código ordenado para los próximos juegos.
- **Sí:** `games/` en la raíz, junto a `lib/` y `components/`. No es una ruta; la página `/games` sigue en `app/games/`.
- **Sí:** contrato común y registro. Agregar un juego no requiere modificar el reproductor.
- **No:** librería de juegos ni utilidades compartidas entre juegos. Con un solo juego sería adivinar; se extraen cuando el segundo las necesite.
- **Sí:** carga diferida por juego. Cada partida descarga solo su código.
- **Sí:** solo el HUD de la plataforma. Evita información duplicada.
- **Sí:** pantalla de inicio. Evita perder vidas antes de estar listo.
- **Sí:** aspecto neón. Decisión del usuario; reemplaza las líneas blancas del original.
- **Sí:** power-up verde en vez de cyan. El cyan pasa a identificar la nave.
- **Sí:** jugabilidad idéntica, salvo el freno. El original frena más en monitores de más Hz y sería injusto para competir.
- **Sí:** pausa automática sin reanudación automática. El jugador vuelve cuando está listo.
- **Sí:** descartar la partida al salir de la página. Volver a una partida a medias sería confuso.
- **Sí:** espera de 1,2 s antes del modal. Deja ver la explosión y reduce pulsaciones accidentales de ESPACIO sobre GUARDAR.
- **Sí:** puntuaciones en localStorage. El ranking en Supabase necesita tablas, permisos y anti-trampas.
- **Sí:** las animaciones del juego se mantienen con `prefers-reduced-motion`. Son parte de la jugabilidad; las capas de la interfaz sí lo respetan.

## Riesgos

| Riesgo                                                                 | Mitigación                                                                       |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Next oculta la página al navegar y el estado de la partida sobrevive   | Destruir el motor y volver a `ready` en las limpiezas de efectos (pasos 6 y 7).  |
| Strict Mode monta dos veces en desarrollo y duplica bucles o listeners | `destroy` idempotente y estado encerrado en `create`.                            |
| El modal enfoca GUARDAR y un ESPACIO tardío guarda sin querer          | Espera de 1,2 s. Riesgo residual aceptado: solo agrega una marca local.          |
| Actualizar React en cada cuadro baja el rendimiento                    | `onHud` se llama solo cuando cambia un valor.                                    |
| Las puntuaciones locales se pueden falsificar                          | Aceptado mientras sean locales. Se resuelve en la spec de ranking en Supabase.   |
| "Asteroids" es un nombre comercial                                     | Ya identificado en la SPEC 01; el nombre visible está aislado en `lib/games.ts`. |

## Qué **no** entra en esta spec

- Los otros 5 juegos.
- Controles táctiles y gamepad.
- Puntuaciones en Supabase y anti-trampas.
- Sonido.
- Cambios de reglas y disparo continuo.
- Pantalla completa y alta densidad.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
