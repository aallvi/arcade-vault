# SPEC 04 — Conexión de Supabase en Next.js

> **Status:** implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-21
> **Objective:** Conectar la app Next.js al proyecto Supabase existente con `@supabase/ssr` (clientes de navegador y servidor y variables de entorno), sin crear tablas ni cambiar ninguna pantalla.

## Scope

**In:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Variables de entorno `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en `.env.local` y documentadas en `.env.example`.
- `lib/supabase/client.ts`: cliente para Client Components (`createBrowserClient`).
- `lib/supabase/server.ts`: cliente para Server Components, Server Actions y Route Handlers (`createServerClient` con `cookies()`).
- Verificación de la conexión con una llamada que no requiere tablas (ver plan).

**Out of scope (para futuros specs):**

- Tablas, migraciones, RLS, triggers, tipos generados.
- Auth real (email/contraseña, Google OAuth), `profiles`, `proxy.ts` de refresco de sesión, callback OAuth.
- Cambios en `SessionProvider`, `auth-form`, nav o cualquier pantalla (la sesión mock de localStorage sigue igual).
- Scores/leaderboards en BD.
- Service role key (nunca en el cliente; no se usa en este spec).
- Tests automatizados (no hay runner).

## Data model

Este spec no introduce datos ni estructuras de BD. El proyecto Supabase (`crbqizraxtepqddpeoet`) permanece sin tablas.

Variables de entorno:

```
NEXT_PUBLIC_SUPABASE_URL=            # https://crbqizraxtepqddpeoet.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Convenciones:

- Solo URL y publishable key; nunca service role en variables `NEXT_PUBLIC_*`.
- `.env.local` no se commitea (`.env*` ignorado salvo `.env.example`).
- Los clientes exportan funciones `createClient()`; el servidor es `async` (cookies de Next 16 son asíncronas).

## Implementation plan

1. Leer `node_modules/next/dist/docs/` (cookies, variables de entorno, `cacheComponents`). `npm i @supabase/supabase-js @supabase/ssr`. Verificar: `npm run build`.
2. Obtener URL y publishable key con `get_project_url` / `get_publishable_keys`; escribirlas en `.env.local` y dejar `.env.example` con las claves vacías y comentario. Verificar: `.env.local` ignorado por git (`git status`).
3. Crear `lib/supabase/client.ts` y `lib/supabase/server.ts`. Verificar: `tsc --noEmit` y `npm run lint`.
4. Verificar la conexión con un script temporal (fuera del repo o borrado después) que cree un cliente y llame `supabase.auth.getSession()` / `auth.getUser()` y una petición REST a la URL con la publishable key; esperado: respuesta sin error de red ni de clave inválida. Verificar: `npm run build` y las pantallas existentes sin cambios.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `@supabase/supabase-js` y `@supabase/ssr` figuran en `package.json`.
- [ ] `.env.example` lista las 2 variables; `.env.local` tiene valores reales y no aparece en `git status`.
- [ ] `lib/supabase/client.ts` y `lib/supabase/server.ts` existen y exportan `createClient`.
- [ ] Un cliente creado con esas variables responde a `auth.getSession()` sin error de red ni de API key (sesión `null` es válido).
- [ ] La publishable key y la URL son las únicas credenciales presentes; ninguna service role key en el repo ni en `.next/static`.
- [ ] `list_tables` sigue mostrando el esquema `public` sin tablas nuevas.
- [ ] Las pantallas existentes (`/`, `/biblioteca`, `/auth`, `/salon`, `/acerca`) se ven y funcionan igual.

## Decisiones

- **Sí:** `@supabase/ssr` desde ya. Evita rehacer los clientes cuando llegue auth con cookies.
- **No:** `proxy.ts` ahora. Solo sirve para refrescar sesión de auth; sin auth no aporta.
- **No:** tablas/migraciones. Decisión del usuario: por ahora solo la conexión.
- **Sí:** publishable key (clave nueva de Supabase) en vez de `anon` legacy.
- **Sí:** verificar con `auth.getSession()`. Prueba la conexión y la key sin necesitar tablas.
- **Sí:** archivo `04-supabase-conexion.md`. Reemplaza al borrador previo `04-supabase-auth` (auth + profiles), ahora diferido a un spec futuro.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Next 16 cambió `cookies()` (asíncrono) y el modelo de `cacheComponents` | Leer docs locales antes; `createClient` del servidor es `async` |
| Subir la key o `.env.local` por error | `.env*` en `.gitignore`; revisar `git status` antes de commitear |
| Nombre de variable de la key difiere del dashboard | Copiar el valor con `get_publishable_keys`; mantener un solo nombre en `.env.example` |
| Cliente sin uso genera falsa sensación de "integrado" | Las pantallas siguen en mock; auth y datos reales van en specs aparte |

## Qué **no** está en este spec

- Tablas, migraciones, RLS o tipos generados.
- Auth (email, Google), perfiles, `proxy.ts`.
- Scores en BD.
- Cambios visuales o de pantallas.
- Tests automatizados.

Cada uno, si llega, va en su propio spec.
