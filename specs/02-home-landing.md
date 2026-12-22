# SPEC 02 — Home / landing page de Arcade Vault

> **Estado:** Implemented
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-21
> **Objetivo:** Implementar en `/` la landing de `references/templates/home-about/home.jsx`, mover la biblioteca a `/games` y agregar el link "Inicio" al navbar, con datos derivados del seed y localStorage.

## Por qué existe esta spec

Hoy `/` muestra directamente la biblioteca. La plantilla `home-about` define una landing que presenta el producto (hero, features, juegos, stats, actividad, precios, CTA). Esta spec la porta a App Router reutilizando `lib/games.ts` y `lib/storage.ts` de la SPEC 01, sin hardcodear jugadores ni juegos que no existen en el catálogo.

## Alcance

**Dentro:**

- Home en `/` con todas las secciones de la plantilla:
  - **Hero:** siluetas pixel flotantes (8 SVG decorativos `aria-hidden`), eyebrow "▸ INSERTA UNA MONEDA\_" con cursor parpadeante, título en 3 líneas "EL ARCADE / CLÁSICO ESTÁ / DE VUELTA", subtítulo, CTAs "▶ EXPLORAR JUEGOS" (`/games`) y "✦ CREAR CUENTA" (`/auth`), indicador "DESLIZA ▼".
  - **// 01 ¿POR QUÉ ARCADE VAULT?:** 4 feature cards (JUEGOS CLÁSICOS, 100% GRATIS, LADDER BOARDS, SIEMPRE CRECIENDO) con iconos pixel SVG y textos de la plantilla.
  - **// 02 JUEGOS DISPONIBLES AHORA:** rail con los 6 juegos de `GAMES` (icono emoji + color del juego); click → `/juegos/<id>`; botón "VER TODOS LOS JUEGOS →" (`/games`).
  - **Stats:** 3 bloques derivados (ver Modelo de datos).
  - **// 03 ACTIVIDAD EN VIVO:** "▸ ÚLTIMAS PUNTUACIONES" (7 más recientes de todos los juegos, fecha relativa) y "▸ TOP JUGADORES" (top 5) con link "VER SALÓN →" (`/salon-de-la-fama`).
  - **// 04 PRECIOS:** tarjeta "JUGADOR VAULT $0 / SIEMPRE" con lista, botón "EMPEZAR GRATIS →" (`/auth`), sello "FREE PLAY" y FAQ de 3 preguntas, textos de la plantilla.
  - **CTA final:** "¿LISTO PARA JUGAR?" + "INSERTAR MONEDA →" (`/games`).
  - Animación reveal al hacer scroll (IntersectionObserver, threshold 0.12).
- Biblioteca movida de `/` a `/games` (hero actual + `GameLibrary`, sin cambios de contenido).
- Navbar: links "Inicio" (`/`), "Biblioteca" (`/games`), "Salón de la Fama". "Biblioteca" activa en `/games` y `/juegos/*`; "Inicio" activa solo en `/`.
- Actualizar destinos:
  - VOLVER AL VAULT en detalle y en `not-found` → `/games`.
  - Login, registro, social y JUGAR COMO INVITADO en `/auth` → `/games`.
  - Logout → `/` (sin cambio).
  - Logo → `/` (sin cambio).
- Estilos del home portados desde `references/templates/home-about/styles.css` a `app/globals.css`.

**Fuera de alcance (para futuras specs):**

- Página "Acerca de" y su link en el navbar.
- Contador "CRÉDITOS · 03" del navbar de la plantilla.
- Mover `/juegos/[id]` y `/juegos/[id]/jugar` (se mantienen).
- Datos en tiempo real o backend; "ACTIVIDAD EN VIVO" es solo seed + localStorage.
- Juegos jugables.
- Tests automatizados.

## Modelo de datos

No se agregan estructuras persistidas ni claves nuevas de localStorage. Se agregan funciones derivadas en `lib/storage.ts`:

```ts
// lib/storage.ts
export type RecentScore = ScoreEntry & { gameId: GameId };
export type PlayerTotal = { name: string; total: number };

// Todas las puntuaciones (seed + locales) de todos los juegos,
// orden descendente por date, primeras `limit`.
export function getRecentScores(limit: number): RecentScore[];

// Por jugador (excluye guest/"INVITADO"): suma de su mejor score en cada juego.
// Orden descendente por total, primeras `limit`.
export function getTopPlayers(limit: number): PlayerTotal[];

// Cantidad total de puntuaciones registradas (seed + locales).
export function getTotalPlays(): number;

// Hooks con useSyncExternalStore (snapshot de servidor = solo seed), igual que useRanking.
export function useRecentScores(limit: number): RecentScore[];
export function useTopPlayers(limit: number): PlayerTotal[];
export function useTotalPlays(): number;
```

Convenciones:

- Fecha relativa (`lib/format.ts` o helper local en el componente): diferencia en días contra hoy → "hoy", "ayer", "hace N días".
- Desempate de `getRecentScores` con igual `date`: mayor `score` primero.
- Nombre del juego en el ticker: `getGame(gameId).title`.
- Color del jugador en el ticker y barras del top: `color` del juego / proporción `total / total del #1`.
- Stats:
  - `GAMES.length` + "JUEGOS" + "Y CONTANDO".
  - `getTotalPlays()` formateado `toLocaleString("es")` + "PARTIDAS" + "REGISTRADAS".
  - "GLOBAL" + "RANKING" + "COMPITE CON EL MUNDO" (estático).
- Formato numérico: `toLocaleString("es")`, igual que SPEC 01.

## Plan de implementación

1. Mover biblioteca: crear `app/games/page.tsx` con el contenido actual de `app/page.tsx` (hero + `GameLibrary`). Dejar `app/page.tsx` temporal con un placeholder. Verificar `/games` con `npm run build`.
2. Actualizar navbar (`components/Navbar.tsx`): link "Inicio" (`/`, activo solo en `/`), "Biblioteca" → `/games` (activo en `/games` y `/juegos/*`). Mismo cambio en el panel móvil.
3. Actualizar destinos: VOLVER AL VAULT en `app/juegos/[id]/page.tsx` y `app/not-found.tsx` → `/games`; `components/AuthForm.tsx` (submit, social, invitado) → `/games`. Logout y logo siguen en `/`.
4. Agregar `getRecentScores`, `getTopPlayers`, `getTotalPlays` y sus hooks en `lib/storage.ts`, más helper de fecha relativa.
5. Portar CSS del home desde `references/templates/home-about/styles.css` a `app/globals.css` (hero, `.home-silos`/`.silo`, `.section-head`, `.feature-grid`/`.feature-card`, `.mini-rail`/`.mini-card`, `.home-stats`, `.activity-grid`/`.ticker`/`.top-list`, `.pricing-grid`/`.price-card`/`.pricing-faq`, `.home-final`, `.reveal`/`.in`), adaptando `.mini-cover` a icono emoji + `--c`. Respetar `prefers-reduced-motion`.
6. Crear componentes en `components/home/`:
   - `FloatingSilhouettes.tsx`, `FeatureIcon.tsx` (server, SVG estáticos).
   - `Reveal.tsx` (cliente, IntersectionObserver que agrega `.in`).
   - `GamesRail.tsx` (server, `GAMES` → `Link` a `/juegos/<id>`).
   - `HomeStats.tsx`, `RecentScores.tsx`, `TopPlayers.tsx` (cliente, usan los hooks del paso 4).
7. Reescribir `app/page.tsx` con todas las secciones usando `Link` para los CTAs.
8. Pasada final: `npm run lint` y `npm run build` sin errores; revisar consola sin errores de hidratación.

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/` muestra "EL ARCADE / CLÁSICO ESTÁ / DE VUELTA" y las secciones // 01 a // 04 más el CTA final.
- [ ] "▶ EXPLORAR JUEGOS", "VER TODOS LOS JUEGOS →" e "INSERTAR MONEDA →" navegan a `/games`.
- [ ] "✦ CREAR CUENTA" y "EMPEZAR GRATIS →" navegan a `/auth`.
- [ ] `/games` muestra la biblioteca con 6 tarjetas, buscador y select funcionando como en SPEC 01.
- [ ] El rail muestra los 6 juegos con su emoji; click en Tetris navega a `/juegos/tetris`.
- [ ] El stat de juegos muestra "6"; el de partidas muestra 60 sin puntuaciones locales.
- [ ] "ÚLTIMAS PUNTUACIONES" muestra 7 filas con nombre de juego del catálogo y fecha relativa.
- [ ] Guardar una puntuación desde el reproductor la hace aparecer primera en "ÚLTIMAS PUNTUACIONES" con "hoy".
- [ ] "TOP JUGADORES" muestra 5 filas ordenadas descendente, sin "INVITADO"; título sin "HOY".
- [ ] "VER SALÓN →" navega a `/salon-de-la-fama`.
- [ ] Navbar muestra "Inicio", "Biblioteca", "Salón de la Fama"; "Inicio" activo en `/`; "Biblioteca" activo en `/games` y `/juegos/snake`.
- [ ] Navbar no muestra "Acerca de" ni contador de créditos.
- [ ] VOLVER AL VAULT en `/juegos/snake` y en la 404 navega a `/games`.
- [ ] Login con "neo" en `/auth` redirige a `/games`; JUGAR COMO INVITADO también.
- [ ] Logout redirige a `/`.
- [ ] Las secciones aparecen con animación al hacer scroll; con `prefers-reduced-motion: reduce` no hay animaciones.
- [ ] A ≤760px el home se ve en una columna sin scroll horizontal y el menú ☰ incluye "Inicio".
- [ ] No aparecen errores de hidratación en la consola.

## Decisiones

- **Sí:** home en `/`, biblioteca en `/games`. Decisión del usuario; la raíz es la landing como en la plantilla.
- **No:** home en `/inicio`. La URL raíz debe ser la landing.
- **Sí:** mantener `/juegos/[id]` y `/juegos/[id]/jugar`. Evita mover rutas y romper links existentes.
- **Sí:** label "Biblioteca" para `/games`. UI en español; solo cambia la URL.
- **Sí:** solo agregar "Inicio" al navbar. "Acerca de" y créditos van con la spec de About.
- **Sí:** actividad y stats derivados de seed + localStorage. Nombres de juegos coherentes con el catálogo.
- **No:** datos hardcodeados de la plantilla (NEONFOX, "Caída", "12+ JUEGOS"). No coinciden con el catálogo.
- **Sí:** top jugadores = suma de mejores marcas por juego, sin "HOY". El seed no tiene partidas de hoy.
- **Sí:** fecha relativa en últimas puntuaciones. Más cercano a la plantilla que la fecha literal.
- **Sí:** mini cards con emoji + color del juego. Los covers CSS de la plantilla no existen en el catálogo.
- **Sí:** login/registro/invitado → `/games`; logout → `/`. Quien entra quiere jugar; quien sale vuelve a la landing.
- **Sí:** todas las secciones, incluido precios/FAQ. Decisión del usuario.
- **Sí:** CSS en `app/globals.css`. Consistente con SPEC 01.
- **Sí:** componentes del home en `components/home/`. Separa piezas propias de la landing.

## Riesgos

| Riesgo                                                                     | Mitigación                                                                                           |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Hidratación: actividad y stats leen localStorage                           | Hooks con `useSyncExternalStore` y snapshot de servidor solo seed, igual que `useRanking`.           |
| Fecha relativa difiere entre servidor y cliente                            | Calcular "hoy" solo en cliente; snapshot de servidor sin fecha relativa o con fecha literal.         |
| `cacheComponents` con componentes cliente en la página raíz                | Consultar `node_modules/next/dist/docs/` antes del paso 7; mantener la página como server component. |
| Clases CSS de la plantilla colisionan con las de SPEC 01 (`.hero`, `.btn`) | Prefijar o revisar colisiones al portar en el paso 5; no modificar clases existentes.                |
| Links viejos a `/` como biblioteca                                         | Paso 3 revisa todos los `href="/"` y `router.push("/")`.                                             |

## Qué **no** entra en esta spec

- Página "Acerca de".
- Contador de créditos.
- Backend o actividad en tiempo real.
- Juegos jugables.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
