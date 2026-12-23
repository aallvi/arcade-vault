# SPEC 05 — Juego Asteroides (`rocas`) integrado en el reproductor

> **Status:** aprobado
> **Depends on:** SPEC 01
> **Date:** 2026-12-23
> **Objective:** Portar `references/started-games/02-asteroids` a un motor TypeScript sin globales y montarlo, mediante un registro por id, en el reproductor `/juegos/rocas/jugar` en lugar de la arena mock, usando el HUD, la pausa y el modal de fin de partida de la plataforma.

## Scope

**In:**

- Contrato genérico de motor de juego (`lib/games/engine.ts`) reutilizable por futuros juegos (Tetris, Arkanoid).
- Motor de Asteroides en TypeScript (`lib/games/asteroids/engine.ts`): lógica idéntica a `game.js` (nave, balas, asteroides con split por tamaño, partículas, power-up de triple disparo, niveles, vidas, invencibilidad al reaparecer, wrap toroidal, colisiones, dt máx. 50 ms).
- Componente cliente `components/games/asteroids-canvas.tsx` que crea el motor en `useEffect` y lo destruye al desmontar (seguro con React Strict Mode y navegación).
- Registro `components/games/index.ts`: `Record<gameId, ComponentType<GameCanvasProps>>`. Solo `rocas` registrado.
- `GamePlayer` usa el canvas real si el id está en el registro; si no, conserva la arena mock actual (los otros 7 juegos no cambian).
- HUD de la plataforma alimentado por el motor: puntuación, vidas y nivel reales (en `rocas` se elimina el score aleatorio del `setInterval` y el nivel derivado de `score / 2500`).
- Botones conectados: PAUSA/REANUDAR congela el loop; FIN termina la partida; JUGAR DE NUEVO reinicia el motor; al perder la última vida se abre el modal "FIN DEL JUEGO" existente con "GUARDAR PUNTUACIÓN" (vía `saveScore` del `SessionProvider`, sin cambios).
- Teclado igual al original: `←`/`→` rotar, `↑` propulsar, `Espacio` disparar, con `preventDefault` para que no haga scroll.
- Canvas lógico 800×600 escalado por CSS al `.crt-screen` (4:3), estética vectorial blanca sobre negro y power-up cian sin cambios.
- Se queda dentro del canvas solo lo que la plataforma no tiene: el contador del power-up `3x  4.2s`.

**Out of scope (para futuros specs):**

- Controles táctiles / móvil.
- Atajo de teclado de pausa (P/Esc); la pausa es solo por botón.
- Recolorear el juego a la paleta neón, sonido, OVNIs (la descripción de `rocas` en `lib/games.ts` los menciona; el copy no se toca aquí), escalado hiDPI.
- Guardar puntuaciones en Supabase o leaderboard real (sigue la sesión mock y `saveScore` en localStorage).
- Los demás juegos (`started-games/03-tetris`, `04-arkanoid`) y sus ids.
- Auto-pausa al perder foco de la pestaña.
- Tests automatizados (no hay runner).
- Modificar `references/started-games/02-asteroids` (es solo referencia).

## Data model

Este spec no introduce datos persistentes ni cambios en BD. Solo tipos en memoria:

```ts
// lib/games/engine.ts
export interface GameStats {
  score: number;
  lives: number;
  level: number;
}

export interface GameEngineCallbacks {
  onStats: (stats: GameStats) => void; // solo cuando algún valor cambia
  onGameOver: (finalScore: number) => void; // una vez por partida
}

export interface GameEngine {
  pause(): void;
  resume(): void;
  restart(): void; // nueva partida desde cero; reanuda si estaba en pausa
  end(): void; // fuerza game over inmediato (botón FIN)
  destroy(): void; // cancela RAF y quita listeners
}

export type CreateEngine = (
  canvas: HTMLCanvasElement,
  callbacks: GameEngineCallbacks,
) => GameEngine;

// components/games/index.ts
export interface GameCanvasProps {
  onStats: GameEngineCallbacks["onStats"];
  onGameOver: GameEngineCallbacks["onGameOver"];
  paused: boolean;
  runId: number; // cambia al reiniciar → el componente llama engine.restart()
  endSignal: number; // cambia al pulsar FIN → engine.end()
}
export const GAME_CANVASES: Record<string, ComponentType<GameCanvasProps>>;
```

Convenciones:

- `createAsteroids(canvas, callbacks): GameEngine` en `lib/games/asteroids/engine.ts`. Sin variables globales de módulo: todo el estado vive en el closure/clase por instancia.
- Constantes y fórmulas del original se conservan (`RADII`, `SPEEDS`, `POINTS`, `POWERUP_*`, `TRIPLE_SPREAD`, rotación 3.5 rad/s, empuje 260, fricción 0.987, vidas 3, `asteroids = 3 + level`).
- Estados internos: `'playing' | 'dead' | 'gameover'`. El estado `gameover` ya no maneja `Espacio` para reiniciar: reinicia la plataforma.
- `onGameOver` se emite 1 s después de perder la última vida (las partículas siguen animándose); `end()` lo emite de inmediato.
- `onStats` se emite al cambiar score/vidas/nivel, no en cada frame.

## Implementation plan

1. Leer `node_modules/next/dist/docs/` (Client Components, `use client`, efectos) y `references/started-games/02-asteroids/game.js`. Crear `lib/games/engine.ts` con los tipos. Verificar: `tsc --noEmit`.
2. Crear `lib/games/asteroids/engine.ts`: portar clases `Bullet`, `Asteroid`, `PowerUp`, `Ship`, `Particle` con `ctx` y `keys` inyectados (sin `document.getElementById` ni globales); `createAsteroids` registra `keydown/keyup/blur` en `window`, `preventDefault` para flechas y Espacio salvo si el target es `input`/`textarea`, loop con `requestAnimationFrame` y dt ≤ 0.05; HUD y overlay de game over del canvas eliminados (se conserva el contador `3x`); implementa `pause/resume/restart/end/destroy` y callbacks. Verificar: `tsc --noEmit` y `npm run lint`.
3. Crear `components/games/asteroids-canvas.tsx` (`"use client"`): `<canvas width={800} height={600}>` con CSS `width:100%; height:100%`, `useEffect` que crea el motor y devuelve `destroy`; efectos que sincronizan `paused`, `runId` y `endSignal` con el motor. Crear `components/games/index.ts` con `GAME_CANVASES = { rocas: AsteroidsCanvas }`. Verificar: lint y tipos.
4. Modificar `components/game-player.tsx`: si `GAME_CANVASES[game.id]` existe, renderizar el canvas dentro de `.crt-screen` en lugar de `.game-arena`, desactivar el `setInterval` de score mock, tomar `score/lives/level` de `onStats`, abrir el modal en `onGameOver`, PAUSA → `paused`, FIN → incrementar `endSignal`, JUGAR DE NUEVO → incrementar `runId` (además del reset de estado actual). Los juegos sin motor siguen exactamente igual. Verificar: `/juegos/caida/jugar` sin cambios; `npm run build`.
5. Estilos mínimos anexados a `app/globals.css` (`.game-canvas { display:block; width:100%; height:100%; background:#000 }`); sin tocar clases existentes. Verificar: el canvas llena el CRT sin deformarse a 4:3.
6. Verificación end-to-end con Playwright (capturas en `.playwright-screenshots/`, borrar al terminar): jugar `/juegos/rocas/jugar` con teclado, pausar, FIN, guardar puntuación, reiniciar, salir y volver.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores; `tsc --noEmit` limpio.
- [ ] `/juegos/rocas/jugar` muestra el canvas del juego (nave centrada, 4 asteroides grandes) dentro del CRT; no aparece la arena mock.
- [ ] `←` `→` rotan, `↑` propulsa (llama visible), `Espacio` dispara (cooldown 0.2 s); la página no hace scroll con esas teclas.
- [ ] Al destruir un asteroide el HUD de la plataforma suma 20 / 50 / 100 según tamaño grande / medio / pequeño, y los asteroides se dividen en 2 de tamaño inferior (el pequeño no se divide).
- [ ] Al chocar la nave baja 1 vida en el HUD (♥), reaparece tras 2 s con 3 s de invencibilidad parpadeante.
- [ ] Al limpiar todos los asteroides el HUD sube de nivel y aparecen `3 + nivel` asteroides.
- [ ] El power-up `3x` aparece (garantizado a las 5 destrucciones si no cayó antes), al recogerlo dispara 3 balas durante 5 s y el canvas muestra `3x  N.Ns`.
- [ ] PAUSA congela nave, asteroides y balas y muestra "EN PAUSA"; REANUDAR continúa sin salto de movimiento (sin dt acumulado).
- [ ] FIN abre de inmediato el modal "FIN DEL JUEGO" con la puntuación actual; perder la última vida lo abre ~1 s después.
- [ ] "GUARDAR PUNTUACIÓN" guarda `{ game: "rocas", score, name }` vía `saveScore`; escribir iniciales en el input del modal con la barra espaciadora no dispara la nave ni hace `preventDefault`.
- [ ] JUGAR DE NUEVO reinicia desde cero (score 0, 3 vidas, nivel 1, 4 asteroides) y la partida es jugable.
- [ ] Navegar fuera con SALIR / volver atrás y regresar no deja loops ni listeners duplicados (una sola nave responde, un solo RAF activo); sin warnings en consola con Strict Mode.
- [ ] Los demás ids (p. ej. `/juegos/caida/jugar`) siguen mostrando la arena mock con su score simulado.
- [ ] El canvas escala sin deformarse a 1280 px y a 390 px de ancho, sin scroll horizontal.
- [ ] `references/started-games/02-asteroids` no fue modificado (`git status`).

## Decisiones

- **Sí:** registro por id (`GAME_CANVASES`). Tetris y Arkanoid solo registran su componente; `GamePlayer` no se vuelve a tocar.
- **No:** `if (game.id === 'rocas')` dentro de `GamePlayer`. Obliga a refactorizar al siguiente juego.
- **Sí:** motor TS puro sin globales, creado/destruido en `useEffect`. El `game.js` original usa globales y listeners permanentes, que se duplicarían con Strict Mode y navegación.
- **No:** copiar `game.js` tal cual. Reinicio y destrucción serían frágiles.
- **Sí:** HUD, pausa y fin de partida de la plataforma. Una sola fuente de verdad visual y el score llega al flujo existente de `saveScore`.
- **Sí:** conservar `3x N.Ns` en el canvas. El HUD de la plataforma no tiene espacio para estados de power-up.
- **Sí:** el reinicio por `Espacio` del original se elimina; reinicia el modal de la plataforma.
- **Sí:** canvas lógico 800×600 escalado por CSS. Mantiene la física y los tamaños del original sin cambios.
- **No:** hiDPI, táctil, atajo de pausa, auto-pausa por blur, recoloreo neón: ampliarían el alcance; cada uno es candidato a spec propio.
- **Sí:** el id sigue siendo `rocas` y `lib/games.ts` no cambia. El copy y el cover ya existen en SPEC 01.
- **Sí:** puntuaciones siguen en mock/localStorage. Persistencia real en Supabase va en otro spec.

## Riesgos

| Riesgo                                                                                          | Mitigación                                                                                                                              |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| React Strict Mode monta/desmonta el efecto dos veces y duplica loops/listeners                  | `destroy()` cancela el RAF y quita todos los listeners; verificar en dev con `reactStrictMode` activo                                   |
| `preventDefault` de Espacio rompe el input de iniciales del modal o clic con teclado en botones | Ignorar el evento si el target es `input`/`textarea`; ejecutar `blur()` del botón de PAUSA tras el clic para que Espacio no lo reactive |
| `onStats` en cada frame provoca re-renders de `GamePlayer` a 60 fps                             | Emitir solo cuando score, vidas o nivel cambian                                                                                         |
| Reanudar tras PAUSA aplica un dt enorme                                                         | Reiniciar `lastTime` al reanudar; además el dt se limita a 50 ms                                                                        |
| `cacheComponents` / modelo de rendering de Next 16                                              | El canvas es Client Component en una página estática; leer docs locales antes de codificar                                              |
| Líneas de 1.5 px se ven borrosas al escalar el canvas                                           | Aceptado en este spec; hiDPI/escala entera quedan para un spec posterior                                                                |
| La descripción de `rocas` promete OVNIs que el juego no tiene                                   | Fuera de scope; se documenta, no se cambia el copy                                                                                      |
| Estado mock (`lives = 3`, `level` por score) queda inconsistente en juegos sin motor            | Se conserva el comportamiento actual para ids fuera del registro                                                                        |

## Qué **no** está en este spec

- Controles táctiles, sonido, OVNIs, recoloreo o hiDPI.
- Persistencia de puntuaciones en Supabase o leaderboard real.
- Los otros juegos de `references/started-games` (Tetris, Arkanoid).
- Auto-pausa por foco y atajo de pausa por teclado.
- Tests automatizados.

Cada uno, si llega, va en su propio spec.
