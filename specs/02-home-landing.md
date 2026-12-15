# SPEC 02 — Home (landing) en `/`

> **Status:** aprobado
> **Depends on:** SPEC 01
> **Date:** 2026-12-15
> **Objective:** Crear la página de inicio en `/` portando `references/home-about/home.jsx`, y mover la biblioteca a `/biblioteca`.

## Scope

**In:**

- Nueva página `/` con 7 secciones del prototipo: hero (silhouettes flotantes + CTAs), "¿Por qué Arcade Vault?", "Juegos disponibles ahora" (6 mini-cards), stats, "Actividad en vivo" (últimas puntuaciones + top jugadores hoy), precios + FAQ, CTA final.
- Biblioteca se mueve de `/` a `/biblioteca` (mismo contenido y hero que hoy).
- Nav (desktop + panel móvil): agregar "Inicio" (`/`); "Biblioteca" apunta a `/biblioteca`.
- Actualizar todos los links que hoy apuntan a `/` como biblioteca: "VOLVER AL VAULT" (detalle y reproductor), "VOLVER A LA BIBLIOTECA" (salón), redirección tras login/invitado, logo del nav sigue yendo a `/` (home).
- Animación de entrada `reveal` por sección con `IntersectionObserver`.
- Estilos del home anexados a `app/globals.css` (solo clases `home-*`, `feature-*`, `mini-*`, `stat-*`, `activity-*`, `pricing-*`, `reveal`, etc.).
- Datos mock estáticos tipados en `lib/home.ts`.
- Stat "JUEGOS" calculado con `GAMES.length` en vez del "12+" del prototipo.

**Out of scope (para futuros specs):**

- Página "Acerca de" y formulario de contacto (`about.jsx`; spec aparte). El nav no incluye "Acerca de" todavía.
- Actividad en vivo real (websocket/API). Los datos son fijos.
- Estilos de about/contact de `references/home-about/styles.css`.
- Backend, auth real, pagos (la sección PRECIOS es solo informativa, plan $0).
- Tests automatizados.

## Data model

```ts
// lib/home.ts
import type { GameColor } from "@/lib/games";

export interface FeatureItem {
  icon: "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET";
  title: string;
  desc: string;
  color: GameColor;
}

export interface RecentScore {
  player: string;
  game: string;       // título legible, ej. "Caída"
  score: number;
  ago: string;        // "hace 2 min"
  color: GameColor;
}

export interface TopPlayer {
  rank: number;
  player: string;
  score: number;
}

export interface HomeStat {
  n: string;          // "8", "MILES", "GLOBAL"
  unit: string;
  sub: string;
}

export const FEATURES: FeatureItem[];       // 4 items
export const RECENT_SCORES: RecentScore[];  // 7 items
export const TOP_PLAYERS: TopPlayer[];      // 5 items
export const FAQ: { q: string; a: string }[]; // 3 items
export const PRICE_BENEFITS: string[];      // 6 items
export function getHomeStats(gameCount: number): HomeStat[];
```

Convenciones:

- Textos y datos iguales a `home.jsx`, salvo el stat de juegos (`String(GAMES.length)` + "JUEGOS" + "Y CONTANDO").
- Mini-cards: `GAMES.slice(0, 6)`.
- Números con `toLocaleString("es-ES")` (`fmt` de `lib/scores.ts`).
- No hay persistencia nueva.

## Implementation plan

1. Anexar a `app/globals.css` las clases del home tomadas de `references/home-about/styles.css` (hero, silos, secciones, feature, mini, stats, activity, pricing, final, reveal, keyframes `bounce`/`float`). No tocar clases existentes ni about/contact. Verificar: `npm run build` y las 5 pantallas de SPEC 01 se ven igual.
2. Crear `lib/home.ts` con los datos mock tipados. Verificar: `tsc --noEmit`.
3. Mover biblioteca: crear `app/biblioteca/page.tsx` (hero + `<Library />`, metadata "Biblioteca"), actualizar links de detalle, reproductor, salón y `auth-form.tsx` a `/biblioteca`, y actualizar `components/nav.tsx` (link "Inicio", estados activos). `/` queda con un placeholder mínimo. Verificar: `/biblioteca` idéntica a la antigua `/`, nav marca bien.
4. Crear `components/home/silhouettes.tsx`, `components/home/feature-icon.tsx` y `components/home/reveal.tsx` (client, `IntersectionObserver`, respeta `prefers-reduced-motion`). Verificar: build.
5. Crear `app/page.tsx` con hero, "¿Por qué…?" y "Juegos disponibles ahora" (`components/home/mini-card.tsx`). Verificar: CTAs navegan a `/biblioteca` y `/auth`; mini-card abre `/juegos/[id]`.
6. Agregar secciones stats y actividad en vivo (últimas puntuaciones + top jugadores, link "VER SALÓN →" a `/salon`). Verificar: 3 stats, 7 filas de ticker, 5 filas de top.
7. Agregar precios + FAQ y CTA final ("INSERTAR MONEDA →" a `/biblioteca`, "EMPEZAR GRATIS →" a `/auth`); metadata de `/`. Verificar con Playwright (capturas en `.playwright-screenshots/`).

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/` renderiza las 7 secciones en orden: hero, por qué, juegos, stats, actividad, precios, CTA final.
- [ ] `/biblioteca` responde 200 y muestra las 8 cards con búsqueda y chips funcionando.
- [ ] Hero: "EXPLORAR JUEGOS" lleva a `/biblioteca`; "CREAR CUENTA" lleva a `/auth`.
- [ ] La sección de juegos muestra exactamente 6 mini-cards; click en una abre `/juegos/[id]` correspondiente.
- [ ] "VER TODOS LOS JUEGOS →" y "INSERTAR MONEDA →" llevan a `/biblioteca`; "EMPEZAR GRATIS →" lleva a `/auth`; "VER SALÓN →" lleva a `/salon`.
- [ ] El primer stat muestra el número real de juegos (`8`), no "12+".
- [ ] Actividad muestra 7 filas de últimas puntuaciones y 5 de top jugadores, con top1/top2/top3 resaltados.
- [ ] Las secciones con `reveal` aparecen al hacer scroll; con `prefers-reduced-motion: reduce` son visibles sin animación.
- [ ] Nav muestra "Inicio", "Biblioteca", "Salón de la Fama" en desktop y panel móvil; "Inicio" activo solo en `/`; "Biblioteca" activo en `/biblioteca` y `/juegos/*`.
- [ ] "VOLVER AL VAULT" (detalle, reproductor) y "VOLVER A LA BIBLIOTECA" (salón) llevan a `/biblioteca`.
- [ ] Login y "Jugar como invitado" redirigen a `/biblioteca`.
- [ ] El logo del nav lleva a `/`.
- [ ] Sin errores ni warnings de hidratación en consola en `/`.
- [ ] En ancho móvil el home no tiene scroll horizontal y los grids colapsan (features 1–2 columnas, mini-rail 2–3, stats 1).

## Decisiones

- **Sí:** home en `/` y biblioteca en `/biblioteca`. Replica el prototipo (landing primero, catálogo después).
- **No:** home en `/inicio`. Deja la raíz como catálogo y no es lo que pide el diseño.
- **Sí:** solo home en este spec. About/Contacto es otra pantalla con su propio formulario y estados.
- **Sí:** portar las 7 secciones corrigiendo cifras. El "12+ JUEGOS" contradice el catálogo (8).
- **Sí:** datos de actividad/top estáticos en `lib/home.ts`. No hay backend; se reemplazan cuando exista.
- **Sí:** anexar CSS a `app/globals.css`. Mantiene la convención de SPEC 01 (un solo CSS).
- **No:** archivo `home.css` separado. Rompe la convención.
- **Sí:** tras login/invitado ir a `/biblioteca`, como el prototipo (`navigate biblioteca`). Evita volver al landing recién abandonado.
- **Sí:** página `/` como Server Component; solo `reveal` es client.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Secciones `reveal` quedan invisibles si el JS falla o antes de hidratar | Estado inicial visible con `prefers-reduced-motion`; el observer solo agrega `in`. Verificar el flash en la captura |
| `references/home-about/styles.css` cambia clases compartidas (nav, btn) respecto a `templates/styles.css` | En el paso 1 comparar con `diff` y portar solo las clases nuevas; si hay cambios en clases compartidas, parar y decidir |
| Cambiar `/` rompe links y tests manuales de SPEC 01 | Paso 3 actualiza todos los links; criterios de aceptación los cubren |
| Hero de pantalla completa y silhouettes absolutas desbordan en móvil | Revisar con Playwright a 390px de ancho |
| Textos del prototipo mencionan juegos que no existen (Arkanoid, Tetris, Snake) | Se mantienen como copy de marca; decidir en spec de contenido si se cambian |

## Qué **no** está en este spec

- Página "Acerca de" ni formulario de contacto.
- Actividad en vivo o ranking reales.
- Pagos o planes de precios reales.
- Cambios a los 8 juegos o a sus pantallas, salvo los links de retorno.
- Tests automatizados.

Cada uno, si llega, va en su propio spec.
