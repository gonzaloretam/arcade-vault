# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Proyecto

Arcade Vault: plataforma para jugar online y competir por la mayor cantidad de puntos. UI y textos en español.

- Jugables, con ranking global: Asteroids, Tetris, Arkanoid, Snake, Turno Nocturno (ver referencias `\references\implemented-games.md`)
- PRÓXIMAMENTE (en catálogo, sin motor): Pac-Man, Space Invaders.
- Auth con Supabase (email, Google, GitHub). Sin sesión se juega como invitado.
- Formulario de contacto en `/about` con Resend.

## Flujo de trabajo

**Spec Driven Design**: escribir la spec en `specs/NN-slug.md` antes de implementar. El usuario la aprueba (`Draft` → `Approved`); al terminar queda `Implemented`. Opciones en `specs/.spec-config.yml`: `/spec-impl` crea la rama `spec-NN-slug` y no hace commits.

| Skill              | Uso                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| `/spec`            | Spec de una funcionalidad                                                                           |
| `/add-game`        | Spec de un juego nuevo o portado; usar en vez de `/spec` para juegos                                |
| `/spec-impl`       | Implementar una spec aprobada                                                                       |
| `/spec-impl-game`  | Implementar la spec aprobada de un juego; al terminar lanza `skin-designer` y luego `mobile-porter` |
| `/frontend-design` | Usar siempre al diseñar interfaz                                                                    |

Agente `game-planner` (`.claude/agents/`): decide qué juego agregar, antes de `/add-game`. Recuerda sus sugerencias en `.claude/agent-memory/game-planner/`; informarle si el usuario acepta, rechaza o pospone una.

Agente `game-jam` (`.claude/agents/`): recibe un tema o un juego clásico y escribe, sin preguntar, 2 o 3 specs `Draft` en `specs/game-jam/<game-id>/`: etapas de un mismo juego (01 base jugable con ranking, 02 ampliación, 03 opcional), fieles al original y adaptadas a la plataforma. No inventa juegos. Implementarlas con `/spec-impl-game` y la ruta completa.

Agente `skin-designer` (`.claude/agents/`): revisa que todo juego con motor tenga al menos las skins `clasico` (default, el aspecto actual), `neon` y `retro`, y escribe specs `Draft` en `specs/` con las que falten. No escribe código. Usarlo después de implementar un juego.

Agente `mobile-porter` (`.claude/agents/`): revisa páginas y juegos en el navegador, con emulación táctil, de 320 px a escritorio, y escribe specs `Draft` en `specs/` con las correcciones. Se basa en `specs/11-controles-tactiles.md`. No escribe código. Requiere `npm run dev` activo y el MCP de Playwright. Usarlo después de implementar una pantalla o un juego.

`/spec` y `/spec-impl` vienen de `Klerith/fernando-skills` (`npx skills@latest add Klerith/fernando-skills`); `/add-game` y `/spec-impl-game` son propias del repo (`.claude/skills/`). `/spec-impl-game` lee y sigue el `SKILL.md` de `/spec-impl`: no duplicar sus reglas.

## Comandos

- `npm run dev` — servidor dev (http://localhost:3000)
- `npm run build` — build producción (también valida tipos)
- `npm run lint` — ESLint (flat config, `eslint-config-next` core-web-vitals + typescript)
- Sin framework de tests configurado aún.
- Hook `PostToolUse` (`.claude/hooks/format-file.mjs`): corre Prettier y ESLint `--fix` tras cada Write/Edit. No cubre archivos escritos por shell.

## Arquitectura

- `app/`: rutas `/`, `/games` (biblioteca), `/juegos/[id]`, `/juegos/[id]/jugar`, `/salon-de-la-fama`, `/about`, `/auth` (+ `callback` y `confirm`).
- `lib/games.ts`: catálogo visual (`GameId`, `GAMES`).
- `games/<id>/`: motor de cada juego, TypeScript sin React. Contrato en `games/types.ts`; ejemplo canónico `games/asteroids/`.
- `games/registry.ts`: carga diferida. Estar en `GAME_LOADERS` es lo que hace jugable a un juego.
- `components/Player.tsx`: inicio, HUD, pausa (`P` reservada) y fin de partida; el motor no los implementa.
- `components/TouchPad.tsx` (botonera) y `components/TouchDragArea.tsx` (arrastre): controles táctiles que cada juego declara en `touch`; llegan al motor por `press`, `release` y `drag`.
- Vista compacta: con puntero táctil (`lib/use-touch-device.ts`), `Player` cubre la ventana en partida y pausa con `data-compact`. El canvas no debe cambiar de lugar en el árbol: se perdería la partida.
- `components/previews/`: animaciones de los juegos PRÓXIMAMENTE.
- `public/assets/<id>/`: imágenes y sonidos. Imágenes se precargan antes de `create` (ver `games/snake/index.ts`).
- `references/`: material de referencia solo local, ignorado por git; puede no existir.

Pasos y reglas para agregar un juego: README, "Agregar un juego".

## Supabase y puntuaciones

- Clientes tipados en `lib/supabase/` (`client.ts` navegador, `server.ts` route handlers). Devuelven `null` sin variables de entorno: la app debe seguir funcionando como invitado.
- `proxy.ts` refresca la sesión; no protege rutas.
- Con sesión, marcas en Supabase (`lib/scores.ts`); invitados, en localStorage (`lib/storage.ts`).
- Leer datos remotos en cliente con `useRemote` (`load` debe ser estable) y el usuario con `useUser`.
- Tablas `games`, `profiles`, `scores`; vistas `leaderboard`, `top_players`. RLS activo: solo usuarios con sesión insertan, hasta `games.max_score`.
- Cambios de esquema: migración en `supabase/migrations/` y actualizar `lib/supabase/database.types.ts`. Un juego sin fila en `games` no puede guardar puntuaciones.
- `display_name` (SQL) y `getDisplayName` (`lib/auth.ts`) comparten regla: cambiar ambas.
- MCP de Supabase en `.mcp.json`, apunta al proyecto remoto.

Variables de entorno: `.env.template`; configuración de Resend y Supabase en README.

## Stack y particularidades

- Next.js 16.5 (App Router, `app/`), React 19.3, TypeScript strict, Tailwind CSS 4.
- Next.js con APIs distintas a las conocidas: consultar `node_modules/next/dist/docs/` antes de escribir código.
- `next.config.ts` activa `cacheComponents` y `partialPrefetching` — afecta cómo se cachean/renderizan componentes y fetches; revisar docs de Cache Components antes de usar data fetching.
- Tailwind 4 vía loader `@tailwindcss/turbopack` (configurado en `turbopack.rules`), no PostCSS. Tema en `app/globals.css` con `@theme inline`; no hay `tailwind.config`.
- Con Cache Components, leer `params` dentro de `<Suspense>`. Next oculta las páginas al navegar en vez de desmontarlas: limpiar estado y recursos en el cleanup de los efectos.
- Tipos globales de rutas generados por Next (ej. `LayoutProps<"/">`, `PageProps`) — usarlos en vez de tipar props a mano.
- Alias de import `@/*` → raíz del repo.
- `experimental.agentFeedback` activo: ver sección de feedback en `AGENTS.md`.
