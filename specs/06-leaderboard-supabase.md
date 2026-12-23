# SPEC 06 — Tabla de juegos y leaderboards por juego en Supabase

> **Status:** aprobado
> **Depends on:** SPEC 01, SPEC 04, SPEC 05
> **Date:** 2026-12-23
> **Objective:** Crear en Supabase una tabla `games` y una tabla de scores por cada juego, guardar las puntuaciones de fin de partida mediante una Server Action y mostrar el leaderboard real en `/salon`, en `/juegos/[id]` y en el modal de fin de partida.

## Scope

**In:**

- Migración SQL: tabla `games` (catálogo, 8 filas seed con los ids de `lib/games.ts`) y 8 tablas de scores, una por juego (`scores_<id>`, guiones → guion bajo).
- RLS: `anon` puede `SELECT` e `INSERT` en las tablas de scores; solo `SELECT` en `games`; sin `UPDATE`/`DELETE`.
- Restricciones en BD: `score >= 0`, `player_name` de 1 a 10 caracteres.
- `lib/leaderboard.ts`: mapa `gameId → tabla` (whitelist) y funciones de lectura (`getTopScores`, `getBestScore`, `getRank`).
- Server Action `submitScore(gameId, playerName, score)` en `app/juegos/[id]/jugar/actions.ts` (inserta con el cliente de `lib/supabase/server.ts`, valida `gameId` contra la whitelist y devuelve el rango obtenido).
- `GamePlayer`: "GUARDAR PUNTUACIÓN" llama a `submitScore`; el modal muestra el rango obtenido (`#N en ROCAS`) o un error reintentable.
- `/salon`: reemplaza `seededScores` por el top 12 real por juego (podio + tabla, mismo diseño). Estado vacío "SÉ EL PRIMERO" cuando no hay filas.
- `/juegos/[id]`: reemplaza el leaderboard mock por el top 10 real del juego.
- "Tu mejor marca" en `/salon`: mejor score real donde `player_name = user.name` (la sesión mock); si no tiene scores, se oculta la fila.
- Eliminar `seededScores`, `PLAYERS` y `ScoreRow` mock de `lib/scores.ts` (se conserva `fmt`) y el `saveScore`/`av_scores` de localStorage de `SessionProvider`.

**Out of scope (para futuros specs):**

- Auth real, perfiles, FK a usuarios, "mis partidas" por usuario.
- Anti-trampa: validación del score en servidor, rate limit, captcha. Solo límites en BD.
- Service role key (no se usa).
- Seed de scores ficticios; el salón arranca vacío.
- Fallback a localStorage si Supabase falla (solo mensaje de error).
- Motores de los otros 7 juegos (sus tablas existen pero quedan vacías hasta que tengan motor).
- Paginación, filtros por fecha, realtime, tabla de scores globales entre juegos.
- Tipos generados (`generate_typescript_types`): se escriben tipos a mano en `lib/leaderboard.ts`.
- Tests automatizados (no hay runner).

## Data model

```sql
-- catálogo
create table public.games (
  id         text primary key,          -- 'rocas', 'bloque-buster', ...
  title      text not null,
  created_at timestamptz not null default now()
);

-- una por juego; mismo esquema (ejemplo: rocas)
create table public.scores_rocas (
  id          bigint generated always as identity primary key,
  game_id     text not null default 'rocas' references public.games(id),
  player_name text not null check (char_length(player_name) between 1 and 10),
  score       integer not null check (score >= 0),
  created_at  timestamptz not null default now()
);
create index scores_rocas_score_idx on public.scores_rocas (score desc, created_at asc);

alter table public.scores_rocas enable row level security;
create policy "scores_rocas_select" on public.scores_rocas for select to anon using (true);
create policy "scores_rocas_insert" on public.scores_rocas for insert to anon with check (true);
```

Tablas: `scores_bloque_buster`, `scores_caida`, `scores_serpentina`, `scores_gloton`, `scores_invasores`, `scores_rocas`, `scores_ranaria`, `scores_duelo_pixel`.

```ts
// lib/leaderboard.ts
export const SCORE_TABLES = {
  "bloque-buster": "scores_bloque_buster",
  caida: "scores_caida",
  /* ... 8 ids ... */
} as const;
export type GameId = keyof typeof SCORE_TABLES;

export interface ScoreRow {
  rank: number;
  player_name: string;
  score: number;
  created_at: string; // ISO; se formatea dd/mm/yyyy en UI
}
```

Convenciones:

- Orden del leaderboard: `score desc, created_at asc` (a igualdad gana el más antiguo).
- Rango = `1 + count(score > mi_score)` en la misma tabla.
- Nombre del jugador en mayúsculas, recortado a 10 caracteres en la Server Action antes de insertar.
- Nombres de tabla nunca vienen del cliente: se resuelven con `SCORE_TABLES[gameId]`; un id desconocido devuelve error sin consultar.
- La migración se aplica con `apply_migration` y se guarda copia en `supabase/migrations/`.

## Implementation plan

1. Leer `node_modules/next/dist/docs/` (Server Actions, `cacheComponents`, data fetching en Server Components). Aplicar la migración con `apply_migration` (`games` + seed + 8 tablas + índices + RLS). Verificar: `list_tables` muestra 9 tablas con RLS activa; `get_advisors` sin alertas críticas nuevas.
2. Crear `lib/leaderboard.ts` (whitelist, tipos, `getTopScores`, `getBestScore`, `getRank`) usando `lib/supabase/server.ts`. Verificar: `tsc --noEmit` y `npm run lint`.
3. Crear la Server Action `submitScore` en `app/juegos/[id]/jugar/actions.ts` (valida id, nombre y score entero ≥ 0; inserta; devuelve `{ ok, rank }` o `{ ok: false, error }`). Verificar: invocarla con un script/Playwright y ver la fila con `execute_sql`.
4. Conectar `components/game-player.tsx`: "GUARDAR PUNTUACIÓN" llama a `submitScore`, muestra rango o error, bloquea doble envío. Quitar `saveScore` de `SessionProvider`. Verificar: partida en `/juegos/rocas/jugar` y fila nueva en `scores_rocas`.
5. `/juegos/[id]`: reemplazar `seededScores` por `getTopScores(id, 10)` con estado vacío. Verificar: la fila guardada aparece en el detalle de `rocas`; otro juego muestra "SÉ EL PRIMERO".
6. `/salon`: `app/salon/page.tsx` obtiene el top 12 de los 8 juegos en paralelo y los pasa a `HallOfFame`; podio y tabla con N<3 filas; "tu mejor marca" real. Quitar `seededScores`/`PLAYERS` de `lib/scores.ts`. Verificar: `npm run build` y `npm run lint`.
7. Verificación end-to-end con Playwright (capturas en `.playwright-screenshots/`, borrar al terminar): guardar 3 scores con nombres distintos, ver orden en `/salon` y detalle, recargar y comprobar persistencia, probar error de red.

## Acceptance criteria

- [ ] `npm run build`, `npm run lint` y `tsc --noEmit` terminan sin errores.
- [ ] `list_tables` muestra `games` (8 filas con los ids de `lib/games.ts`) y 8 tablas `scores_*`, todas con RLS activa.
- [ ] Con la publishable key, `INSERT` y `SELECT` en una tabla de scores funcionan; `UPDATE` y `DELETE` son rechazados.
- [ ] Insertar `score = -1` o `player_name` vacío o de 11 caracteres es rechazado por la BD.
- [ ] `submitScore` con un `gameId` fuera de la whitelist devuelve error y no ejecuta ninguna consulta.
- [ ] Guardar una puntuación en `/juegos/rocas/jugar` crea una fila en `scores_rocas` con nombre en mayúsculas y el score exacto del HUD.
- [ ] El modal muestra el rango correcto (`#N`); un fallo de red muestra error y permite reintentar sin duplicar filas.
- [ ] Un doble clic en "GUARDAR PUNTUACIÓN" crea una sola fila.
- [ ] `/salon` lista el top 12 real ordenado por `score desc`, sin datos mock; con 0 filas muestra "SÉ EL PRIMERO" y con 1–2 filas el podio no rompe.
- [ ] `/juegos/rocas` muestra el top 10 real; recargar conserva los datos.
- [ ] "Tu mejor marca" muestra el mayor score real de `user.name` y no aparece si no tiene scores o no hay sesión.
- [ ] `seededScores`, `PLAYERS` y `av_scores` ya no existen en el código (`grep`).
- [ ] No hay service role key en el repo ni en `.next/static`.
- [ ] Las demás pantallas (`/`, `/biblioteca`, `/auth`, `/acerca`) siguen igual.

## Decisiones

- **Sí:** tabla `games` + una tabla de scores por juego (decisión del usuario). Cada juego puede evolucionar su esquema (p. ej. nivel, líneas) sin migrar los demás.
- **No:** una sola tabla `scores` con `game_id`. Es lo más simple, pero el usuario pidió tablas separadas.
- **Sí:** `games` como catálogo mínimo y FK desde cada tabla; `lib/games.ts` sigue siendo la fuente de la UI (cover, copy).
- **No:** mover el catálogo completo a BD. Toca biblioteca, home y detalle; spec aparte.
- **Sí:** inserción anónima vía Server Action con publishable key y RLS. No hay auth ni se quiere service role.
- **No:** esperar auth real. Bloquearía el leaderboard.
- **Sí:** whitelist `SCORE_TABLES` en servidor. Evita nombres de tabla arbitrarios desde el cliente.
- **Sí:** sin anti-trampa; límites solo en BD. Sin auth, cualquier defensa del cliente es cosmética. Cualquiera con la publishable key puede insertar scores falsos directamente: riesgo aceptado.
- **Sí:** salón real puro con estado vacío. Se elimina el mock y `av_scores`; no hay migración de datos locales.
- **No:** seed ficticio ni fallback localStorage; añaden datos falsos y duplicación.
- **Sí:** "tu mejor marca" por `player_name = user.name`. Los nombres no son únicos; aceptado hasta que exista auth.
- **Sí:** modifica `SessionProvider` (quita `saveScore`), cambio respecto de SPEC 05, que lo dejaba intacto porque aún guardaba en localStorage.
- **Interpretación registrada:** "una tabla por cada juego" se tomó como `games` (catálogo) + una tabla de scores por juego.

## Riesgos

| Riesgo                                                                                            | Mitigación                                                                             |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Scores falsos insertados directamente con la publishable key                                      | Aceptado; límites `check` en BD. Auth y validación en servidor en spec futuro          |
| Spam de filas por INSERT anónimo                                                                  | Sin mitigación en este spec; rate limit queda fuera de scope                           |
| 8 tablas con esquema duplicado: un cambio exige 8 migraciones                                     | Generar la migración con un bucle SQL (`do $$ ... format(...)`) y documentar el patrón |
| `cacheComponents` / Next 16: lectura de BD en Server Components exige Suspense o marcado dinámico | Leer docs locales antes; leaderboard dinámico con `Suspense` y fallback                |
| Salón con 8 consultas en paralelo por visita                                                      | Top 12 con índice `score desc`; aceptable a esta escala                                |
| Podio con menos de 3 filas rompe el layout                                                        | Slots vacíos con placeholder `---`; criterio de aceptación explícito                   |
| Empates de score                                                                                  | Desempate por `created_at asc` en orden y en rango                                     |
| Nombres duplicados confunden "tu mejor marca"                                                     | Aceptado hasta la llegada de auth                                                      |

## Qué **no** está en este spec

- Auth real, perfiles o scores ligados a usuarios.
- Anti-trampa, rate limit, service role.
- Seed ficticio o fallback localStorage.
- Motores para los otros 7 juegos.
- Paginación, filtros, realtime, ranking global.
- Tipos generados de Supabase.
- Tests automatizados.

Cada uno, si llega, va en su propio spec.
