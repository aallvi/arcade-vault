# SPEC 01 — MVP visual de Arcade Vault (5 pantallas)

> **Status:** aprobado
> **Depends on:** ninguna (usa `app/globals.css` y fuentes ya portadas en `app/layout.tsx`)
> **Date:** 2026-12-15
> **Objective:** Portar a Next.js (App Router) las 5 pantallas del prototipo `references/templates/` (biblioteca, detalle, reproductor, auth, salón de la fama) con datos mock y sin implementar ningún juego.

## Scope

**In:**

- Rutas App Router: `/` (biblioteca), `/juegos/[id]` (detalle), `/juegos/[id]/jugar` (reproductor), `/auth`, `/salon`.
- Nav (desktop + panel móvil con hamburguesa) y footer compartidos en `app/layout.tsx`.
- Biblioteca: hero, búsqueda por nombre, chips de categoría, grid de cards con tilt 3D, estado vacío "NO HAY RESULTADOS".
- Detalle: portada, tags, descripción, stat-strip, leaderboard top 10 mock, botones JUGAR AHORA / VOLVER AL VAULT.
- Reproductor: HUD (jugador, puntuación, vidas, nivel), marco CRT, arena decorativa, PAUSA/REANUDAR, FIN, SALIR, modal "FIN DEL JUEGO" con guardado de puntuación mock.
- Auth: tabs iniciar sesión / crear cuenta, botón invitado, botones sociales (solo visuales).
- Salón de la Fama: tabs por juego, podio top 3, tabla top 12, fila "TU MEJOR MARCA" si hay sesión.
- Sesión mock en `localStorage` (`av_user`) y scores guardados en `av_scores`, igual que el prototipo.
- Datos mock tipados en TypeScript (`Game`, `ScoreRow`) y `seededScores` determinista.
- Página 404 para `id` de juego inexistente.

**Out of scope (para futuros specs):**

- Cualquier lógica de juego real (los 8 juegos).
- Backend, BD, auth real, OAuth Google/GitHub funcional.
- Route handlers / API interna.
- Leaderboards reales alimentados por `av_scores` (se guardan, no se muestran).
- Sistema de créditos real (el contador "CRÉDITOS · 03" es estático).
- Tests automatizados (no hay runner configurado).
- Rediseño del CSS: se reutiliza `app/globals.css` tal cual.

## Data model

```ts
// lib/games.ts
export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type GameColor = "cyan" | "magenta" | "yellow" | "green";

export interface Game {
  id: string;          // slug: "bloque-buster", "caida", ...
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;       // clase CSS "cover-bricks", ...
  color: GameColor;
  best: number;
  plays: string;       // "12.4K"
}

export const GAMES: Game[];                       // 8 juegos de data.jsx
export const CATS: ("TODOS" | Category)[];
export function getGame(id: string): Game | undefined;

// lib/scores.ts
export interface ScoreRow { rank: number; name: string; score: number; date: string } // date "dd/mm/2026"
export function seededScores(seed: number, count?: number): ScoreRow[];

// lib/session.ts (cliente)
export interface User { name: string }            // MAYÚSCULAS, máx 10 chars
export interface SavedScore { game: string; score: number; name: string; at: number }
```

Convenciones:

- `localStorage`: `av_user` (JSON `User | null`), `av_scores` (JSON `SavedScore[]`).
- Seeds iguales al prototipo: detalle `id.length * 17 + 3` (10 filas), salón `id.length * 23 + 7` (12 filas).
- Números formateados con `toLocaleString("es-ES")`.

## Implementation plan

1. Crear `lib/games.ts` y `lib/scores.ts` portando `data.jsx` a TS con tipos. Verificar: `npm run lint` y `tsc` sin errores.
2. Crear `components/session-provider.tsx` (client): contexto con `user`, `login`, `signOut`, `saveScore`; lee `av_user` en `useEffect` (evita mismatch de hidratación).
3. Crear `components/nav.tsx` (client, `usePathname` para estado activo, panel móvil) y footer; integrarlos en `app/layout.tsx` junto al provider. Verificar: nav visible y links navegan.
4. Biblioteca: `components/game-card.tsx` (client, tilt) y `components/library.tsx` (client, búsqueda + chips); `app/page.tsx` la renderiza con hero. Verificar: filtros y vacío.
5. Detalle: `app/juegos/[id]/page.tsx` (server, `generateStaticParams`, `notFound()`) con leaderboard. Verificar: 8 ids renderizan, id inválido da 404.
6. Reproductor: `components/game-player.tsx` (client) y `app/juegos/[id]/jugar/page.tsx`. Verificar: score sube, pausa congela, FIN abre modal, guardar escribe `av_scores`.
7. Auth: `components/auth-form.tsx` (client) y `app/auth/page.tsx`. Verificar: login/registro/invitado redirigen a `/` y nav refleja usuario.
8. Salón: `components/hall-of-fame.tsx` (client, tabs) y `app/salon/page.tsx`. Verificar: cambio de tab recalcula podio y tabla; fila "tu mejor marca" solo con sesión.
9. Actualizar `metadata` por página (título) y limpiar `app/page.tsx` del scaffold.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/`, `/juegos/caida`, `/juegos/caida/jugar`, `/auth`, `/salon` responden 200 y se ven como el prototipo.
- [ ] `/juegos/no-existe` y `/juegos/no-existe/jugar` muestran 404.
- [ ] Biblioteca muestra 8 cards; filtrar "PUZZLE" deja 1; buscar "zzz" muestra "NO HAY RESULTADOS".
- [ ] Click en una card o su botón JUGAR navega a `/juegos/[id]`.
- [ ] Detalle muestra 10 filas de leaderboard con top1/top2/top3 resaltadas.
- [ ] "JUGAR AHORA" lleva a `/juegos/[id]/jugar`; "SALIR" vuelve a `/juegos/[id]`.
- [ ] En el reproductor la puntuación aumenta cada ~220 ms; PAUSA la detiene y muestra overlay "EN PAUSA".
- [ ] FIN abre el modal; GUARDAR PUNTUACIÓN agrega una entrada a `localStorage.av_scores` y muestra "PUNTUACIÓN GUARDADA_"; JUGAR DE NUEVO reinicia a 0.
- [ ] Submit en `/auth` guarda `av_user` con nombre en mayúsculas (máx 10) y redirige a `/`; sin usuario guarda `PLAYER1`.
- [ ] "JUGAR COMO INVITADO" redirige a `/` sin `av_user`.
- [ ] Nav muestra `NOMBRE ▾` con sesión y "Iniciar Sesión" sin ella; click en el nombre cierra sesión.
- [ ] Tras recargar con sesión iniciada, el nav mantiene al usuario sin warning de hidratación en consola.
- [ ] Salón muestra 8 tabs, podio 1-2-3 y 12 filas; la fila "TU MEJOR MARCA" aparece solo con sesión.
- [ ] En ancho <= móvil del CSS, la hamburguesa abre y cierra el panel lateral.
- [ ] Nav marca "Biblioteca" activo en `/`, `/juegos/*`; "Salón de la Fama" activo en `/salon`.

## Decisiones

- **Sí:** rutas reales de App Router. El prototipo usa hash + estado solo por ser HTML suelto.
- **Sí:** páginas como Server Components; client solo donde hay estado/eventos (nav, filtros, tilt, player, auth, salón).
- **Sí:** sesión mock en `localStorage`, leída en `useEffect`. Replica el prototipo sin backend.
- **Sí:** guardar scores en `av_scores` aunque no se muestren. Deja listo el contrato para un spec de leaderboards reales.
- **Sí:** reutilizar `app/globals.css` existente sin modificar clases `av-*`.
- **Sí:** datos mock tipados en `lib/`. Más simple que una API sin valor visual.
- **No:** route handlers mock. Piezas extra sin beneficio en un MVP visual.
- **No:** SPA con estado cliente. Pierde SSR y aprovechamiento de Next.
- **No:** Tailwind utilities para portar estilos. El CSS del prototipo ya está portado y es la fuente de verdad visual.
- **Sí:** URL del reproductor `/juegos/[id]/jugar`. Mantiene jerarquía bajo el juego y el nav activo por prefijo.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents` exige que datos/APIs dinámicas (params, localStorage) no bloqueen el render estático | `generateStaticParams` con los 8 ids; localStorage solo en `useEffect` de componentes cliente; leer `node_modules/next/dist/docs/` antes de codificar |
| Mismatch de hidratación por usuario en nav | Estado inicial `null`, hidratar tras montar |
| `Math.random` en el reproductor rompe pureza/SSR | Solo dentro de `setInterval` en `useEffect` |
| Fuentes: CSS usa `--pixel`/`--mono`, layout expone `--font-press-start`/`--font-jetbrains` | Verificar en paso 3 que `globals.css` mapea las variables; ajustar mapeo, no el CSS de componentes |
| `localStorage` deshabilitado | `try/catch` como en el prototipo; la app sigue funcionando sin persistir |

## Qué **no** está en este spec

- Ningún juego jugable (ni lógica, ni canvas).
- Backend, auth real u OAuth funcional.
- Leaderboards alimentados por puntuaciones guardadas.
- Créditos reales.
- Tests automatizados.

Cada uno, si llega, va en su propio spec.
