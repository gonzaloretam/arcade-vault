# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Proyecto

Arcade Vault: plataforma para jugar online y competir por la mayor cantidad de puntos. Estado actual: scaffold de Create Next App (solo `app/layout.tsx`, `app/page.tsx`).

Flujo de trabajo: **Spec Driven Design** con skills `/spec` y `/spec-impl` (de `Klerith/fernando-skills`, instalar con `npx skills@latest add Klerith/fernando-skills`). Escribir spec antes de implementar. Para agregar un juego, generar la spec con `/add-game`.

## Skills

Usa siempre /frontend-design para diseñar la interfaz de usuario

## Comandos

- `npm run dev` — servidor dev (http://localhost:3000)
- `npm run build` — build producción (también valida tipos)
- `npm run lint` — ESLint (flat config, `eslint-config-next` core-web-vitals + typescript)
- Sin framework de tests configurado aún.

## Stack y particularidades

- Next.js 16.5 (App Router, `app/`), React 19.3, TypeScript strict, Tailwind CSS 4.
- Next.js con APIs distintas a las conocidas: consultar `node_modules/next/dist/docs/` antes de escribir código.
- `next.config.ts` activa `cacheComponents` y `partialPrefetching` — afecta cómo se cachean/renderizan componentes y fetches; revisar docs de Cache Components antes de usar data fetching.
- Tailwind 4 vía loader `@tailwindcss/turbopack` (configurado en `turbopack.rules`), no PostCSS. Tema en `app/globals.css` con `@theme inline`; no hay `tailwind.config`.
- Tipos globales de rutas generados por Next (ej. `LayoutProps<"/">`, `PageProps`) — usarlos en vez de tipar props a mano.
- Alias de import `@/*` → raíz del repo.
- `experimental.agentFeedback` activo: ver sección de feedback en `AGENTS.md`.
