# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: plataforma para jugar online y competir por puntos. Spec-driven (README menciona `/spec` y `/spec-impl`; skills de Klerith/fernando-skills). Estado: scaffold de Create Next App, solo `app/layout.tsx`, `app/page.tsx`, `app/globals.css`.

## Commands

- `npm run dev` — dev server
- `npm run build` / `npm start`
- `npm run lint` — ESLint (flat config, `eslint.config.mjs`)
- Sin test runner configurado.

## Stack / gotchas

- Next.js 16.5.1 (App Router, `app/` en raíz, alias `@/*` → raíz), React 19, Tailwind 4 vía `@tailwindcss/turbopack` (loader configurado en `next.config.ts`, no PostCSS).
- **Next.js con breaking changes** vs. conocimiento previo: leer `node_modules/next/dist/docs/` antes de escribir código Next (ver AGENTS.md).
- `next.config.ts` habilita `cacheComponents`, `partialPrefetching` y `experimental.agentFeedback` — afectan modelo de caching/rendering.
- `next dev` reescribe el bloque de AGENTS.md; comitearlo junto con el trabajo.

## Design reference

`resources/resources/templates/` contiene prototipo UI (HTML + JSX + `styles.css`: auth, biblioteca, detalle, reproductor, salón, nav, data mock). Es referencia visual a portar a Next, no código de la app. `resources/__MACOSX` es basura.


## Skills 
usa siempre /frontend-design para diseñar interfaz de usuario
## Playwright
Guarda los screenshots de Playwright en `.playwright-screenshots/` (usa `filename: ".playwright-screenshots/<nombre>.png"`). Borrar al terminar si son temporales.
