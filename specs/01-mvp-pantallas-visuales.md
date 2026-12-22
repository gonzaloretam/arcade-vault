# SPEC 01 — MVP visual: todas las pantallas de Arcade Vault

> **Estado:** Implemented
> **Depende de:** —
> **Fecha:** 2026-12-21
> **Objetivo:** Implementar en Next.js todas las pantallas de `references/templates/ARCADE VAULT.html` (biblioteca, detalle, salón de la fama, auth y reproductor) con datos mock y estado simulado en localStorage, sin ningún juego jugable.

## Por qué existe esta spec

La plantilla HTML es una SPA con router por hash y todo en un archivo. El MVP la traslada a App Router con rutas reales y componentes, para que los juegos y el backend lleguen después sin rehacer la UI. El tema visual (`app/globals.css`) y las fuentes (`app/layout.tsx`) ya están portados; esta spec los reutiliza.

## Alcance

**Dentro:**

- Navbar global: logo (link a `/`), links "Biblioteca" y "Salón de la Fama" con estado activo, botón de sesión, menú hamburguesa en móvil (≤760px).
- Biblioteca (`/`): hero, buscador por nombre/categoría, select de categoría, grid de tarjetas con mejor puntuación y botón JUGAR.
- Detalle (`/juegos/[id]`): título, descripción larga, categoría, botones JUGAR AHORA y VOLVER AL VAULT, panel con top 10.
- Salón de la Fama (`/salon-de-la-fama`): tabs por juego, top 10 con medallas 🥇🥈🥉, fila del usuario resaltada, "TU MEJOR MARCA" o aviso de iniciar sesión.
- Auth (`/auth`): tabs INICIAR SESIÓN / CREAR CUENTA, formulario, botones Google/GitHub simulados, JUGAR COMO INVITADO.
- Reproductor (`/juegos/[id]/jugar`): HUD (jugador, puntuación, vidas, nivel, PAUSA/REANUDAR, SALIR) y monitor CRT con placeholder "juego no conectado" + botón SIMULAR PARTIDA.
- Modal FIN DEL JUEGO: puntuación final, GUARDAR PUNTUACIÓN (efecto máquina de escribir "PUNTUACIÓN GUARDADA"), JUGAR DE NUEVO, VOLVER AL VAULT, aviso para invitados.
- Sesión simulada en localStorage (login, registro, social, logout).
- Puntuaciones guardadas en localStorage y mezcladas con el seed mock.
- `app/loading.tsx` con spinner `.loader`.
- `app/not-found.tsx` con estética arcade; `/juegos/<id-inexistente>` llama `notFound()`.

**Fuera de alcance (para futuras specs):**

- Cualquier juego jugable (Snake y Arkanoid de la plantilla incluidos).
- Carga real de juegos por iframe sandbox.
- Backend, API REST, Supabase, autenticación real, OAuth real.
- Validación de contraseña o correo más allá de atributos HTML (`required`, `minlength`, `type="email"`).
- Tests automatizados.

## Modelo de datos

```ts
// lib/games.ts
export type Game = {
  id: "snake" | "arkanoid" | "tetris" | "pacman" | "invaders" | "asteroids";
  title: string; // "Snake"
  category: string; // "Clásico" | "Acción" | "Puzzle" | "Laberinto" | "Espacial"
  icon: string; // emoji, ej. "🐍"
  color: string; // hex, se pasa como CSS var --c
  short: string; // descripción de tarjeta
  long: string; // descripción de detalle
};
export const GAMES: Game[]; // 6 juegos, mismos datos que la plantilla

export type ScoreEntry = {
  name: string; // nombre en mayúsculas o "INVITADO"
  score: number;
  date: string; // "YYYY-MM-DD"
  guest?: boolean;
};
export const SEED_SCORES: Record<Game["id"], ScoreEntry[]>; // 10 por juego, valores de la plantilla
```

```ts
// lib/storage.ts — localStorage con fallback a memoria
export type User = { name: string };

// Claves:
// "av:v1:user"              → User | null
// "av:v1:scores:<gameId>"   → ScoreEntry[]
```

Convenciones:

- Seed: SEED de la plantilla para `snake` y `arkanoid`; el resto se genera con la misma fórmula (`FAKE` × multiplicador por juego) pero queda fijo en `lib/games.ts`.
- Fechas del seed: `2026-12-01`, `2026-12-03`, ... (patrón `1 + i*2`).
- Ranking = seed + guardados locales, orden descendente por `score`, top 10.
- Nombre de usuario: `toUpperCase()`, máx. 12 caracteres. Social: `GOOGLE_USER` / `GITHUB_USER`.
- Formato numérico: `toLocaleString("es")`.
- Puntaje simulado: entero aleatorio en `[200, 5200)`.

## Plan de implementación

1. Crear `lib/games.ts` con `Game`, `ScoreEntry`, `GAMES` y `SEED_SCORES`. Verificar con `npm run build`.
2. Crear `lib/storage.ts`: `getUser`, `setUser`, `getScores(gameId)`, `saveScore(gameId, score, user)`, `getRanking(gameId)`, `getBest(gameId)`; try/catch con fallback en memoria; evento `av:storage` para notificar cambios. Hook `useUser()` y `useRanking(gameId)` con `useSyncExternalStore` (snapshot de servidor = sin usuario/solo seed) para evitar errores de hidratación.
3. Crear `components/Navbar.tsx` (cliente): logo, links con `usePathname` para estado activo, `AuthButton` (Iniciar Sesión → `/auth`; con sesión "👤 NOMBRE" que hace logout y va a `/`), hamburguesa que abre/cierra `.nav-links.open` y se cierra al navegar. Montarlo en `app/layout.tsx`.
4. Crear `app/loading.tsx` (spinner `.loader`) y `app/not-found.tsx` (mensaje arcade + botón VOLVER AL VAULT).
5. Biblioteca: `components/GameCard.tsx` y `components/GameLibrary.tsx` (cliente, búsqueda + select de categoría, mensaje "No se encontraron juegos..."). Reemplazar `app/page.tsx` con hero + `GameLibrary`.
6. Crear `components/Leaderboard.tsx` (cliente): props `gameId`, `animate`, `highlightMe`, `variant: "compact" | "full"` (compact: columnas # / JUGADOR / PUNTOS / FECHA `MM-DD`; full: RANGO con medallas / JUGADOR / PUNTUACIÓN / FECHA completa).
7. Detalle: `app/juegos/[id]/page.tsx` con `generateStaticParams` desde `GAMES`, `notFound()` si no existe, `Leaderboard` compact en `<aside class="pnl">`.
8. Salón de la Fama: `app/salon-de-la-fama/page.tsx` + `components/HallOfFame.tsx` (cliente): tabs por juego con `?juego=<id>` en la URL (default `snake`, id inválido → `snake`), `Leaderboard` full animado, línea "TU MEJOR MARCA" / "INICIA SESIÓN PARA VER TU MEJOR MARCA".
9. Auth: `app/auth/page.tsx` + `components/AuthForm.tsx` (cliente): tabs login/registro, campo correo solo en registro, submit y botones sociales guardan usuario y navegan a `/`, JUGAR COMO INVITADO → `/`, aviso de invitados.
10. Reproductor: `app/juegos/[id]/jugar/page.tsx` (`generateStaticParams`, `notFound()`) + `components/Player.tsx` (cliente): HUD con jugador, PUNTUACIÓN 0, VIDAS 3, NIVEL 1, PAUSA↔REANUDAR, SALIR → `/juegos/[id]`; `.crt-bezel` > `.crt-screen` > `.crt-placeholder` con título, texto y SIMULAR PARTIDA.
11. `components/GameOverModal.tsx` (cliente): abierto por SIMULAR PARTIDA con puntaje aleatorio; GUARDAR PUNTUACIÓN se deshabilita tras un click, llama `saveScore` y escribe "PUNTUACIÓN GUARDADA" letra a letra (70ms); JUGAR DE NUEVO cierra modal y resetea HUD; VOLVER AL VAULT → `/juegos/[id]`; aviso para invitados.
12. Pasada final: `npm run lint` y `npm run build` sin errores.

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/` muestra hero "ARCADE VAULT", "INSERTA UNA MONEDA PARA JUGAR" y 6 tarjetas.
- [ ] Escribir "acc" en el buscador deja solo Arkanoid y Space Invaders.
- [ ] Elegir categoría "Puzzle" deja solo Tetris.
- [ ] Una búsqueda sin coincidencias muestra "No se encontraron juegos. Prueba con otro nombre o categoría."
- [ ] Click en JUGAR de una tarjeta navega a `/juegos/<id>`.
- [ ] `/juegos/snake` muestra título, descripción, tag "Clásico" y tabla de 10 filas con top 3 en oro/plata/bronce.
- [ ] `/juegos/xyz` y `/juegos/xyz/jugar` muestran la página 404 arcade.
- [ ] `/salon-de-la-fama` abre en Snake; click en tab "Tetris" actualiza tabla y URL a `?juego=tetris`.
- [ ] El link activo del navbar se resalta en magenta en `/` y `/salon-de-la-fama`.
- [ ] En `/auth`, tab CREAR CUENTA muestra campo correo; tab INICIAR SESIÓN no.
- [ ] Enviar login con usuario "neo" redirige a `/` y el navbar muestra "👤 NEO".
- [ ] Click en Google inicia sesión como "GOOGLE_USER".
- [ ] Click en el botón "👤 NOMBRE" cierra sesión y el navbar vuelve a "Iniciar Sesión".
- [ ] La sesión persiste tras recargar la página.
- [ ] `/juegos/tetris/jugar` muestra HUD (INVITADO o nombre, 0, 3, 1) y monitor CRT con placeholder.
- [ ] PAUSA cambia a REANUDAR y viceversa.
- [ ] SIMULAR PARTIDA abre modal FIN DEL JUEGO con puntaje entre 200 y 5199.
- [ ] GUARDAR PUNTUACIÓN queda deshabilitado y muestra "PUNTUACIÓN GUARDADA" con efecto máquina de escribir.
- [ ] Un puntaje guardado que supera al 10º aparece en el top 10 del detalle y del Salón de la Fama tras recargar.
- [ ] Con sesión iniciada, la fila del usuario en el Salón de la Fama se resalta en magenta.
- [ ] Con localStorage bloqueado, la app funciona sin errores (estado solo en memoria).
- [ ] A ≤760px aparece el botón ☰ y abre/cierra el panel lateral de links.
- [ ] No aparecen errores de hidratación en la consola del navegador.
- [ ] Con `prefers-reduced-motion: reduce` no hay animaciones.

## Decisiones

- **Sí:** rutas App Router (`/`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/salon-de-la-fama`, `/auth`). URLs reales y compartibles.
- **No:** SPA con router por hash como la plantilla. Pierde SSR y no escala con Next.
- **Sí:** sesión y puntuaciones simuladas en localStorage. Permite probar los flujos completos sin backend.
- **No:** UI solo estática. No permitiría validar flujos de guardado ni resaltado del usuario.
- **Sí:** claves versionadas `av:v1:*`. Facilita migrar el esquema al llegar el backend.
- **Sí:** reproductor con placeholder + SIMULAR PARTIDA. Ejercita HUD y modal sin implementar juegos.
- **No:** Snake y Arkanoid jugables. Fuera del MVP visual; irán en specs propias.
- **No:** contenedor iframe en esta spec. Sin juegos que cargar, sería código muerto.
- **Sí:** catálogo idéntico a la plantilla (6 juegos, mismos textos y seed). Decisión del usuario.
- **Sí:** `lib/` y `components/` en la raíz con alias `@/`.
- **Sí:** `notFound()` con `app/not-found.tsx` estilizado. Más correcto que redirigir silenciosamente.
- **Sí:** `app/loading.tsx` con spinner, reemplaza el delay artificial de 180ms de la plantilla.
- **Sí:** tab del Salón de la Fama en query `?juego=<id>`. Compartible sin crear una ruta por juego.
- **Sí:** reutilizar clases de `app/globals.css` ya portadas. No se reescribe el tema.

## Riesgos

| Riesgo                                                                                   | Mitigación                                                                                                                 |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| localStorage no disponible (modo privado, bloqueado)                                     | try/catch con fallback a objeto en memoria.                                                                                |
| Errores de hidratación por leer localStorage en el render                                | `useSyncExternalStore` con snapshot de servidor sin usuario y solo seed.                                                   |
| `cacheComponents` activo cambia el comportamiento de páginas con `params`/`searchParams` | Consultar `node_modules/next/dist/docs/` antes de los pasos 7, 8 y 10; envolver en `<Suspense>` lo que use `searchParams`. |
| Nombres de juegos comerciales en el catálogo mock                                        | Datos aislados en `lib/games.ts`; reemplazables en una spec futura.                                                        |

## Qué **no** entra en esta spec

- Juegos jugables.
- Carga de juegos por iframe.
- Backend, API, autenticación real u OAuth real.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
