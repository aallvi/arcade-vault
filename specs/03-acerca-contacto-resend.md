# SPEC 03 — Acerca de + Contacto con envío por Resend en `/acerca`

> **Status:** aprobado
> **Depends on:** SPEC 02
> **Date:** 2026-12-15
> **Objective:** Crear la página `/acerca` (Acerca de + formulario de contacto) portando `references/home-about/about.jsx` tal cual, y enviar el mensaje por correo con Resend mediante una Server Action.

## Scope

**In:**

- Nueva ruta `/acerca` con las dos secciones de `about.jsx`: hero "ACERCA DE ARCADE VAULT" (misión + 3 highlights con icono pixel: HEART, BROWSER, PLANT), divisor animado de 24 píxeles, y "CONTÁCTANOS" (intro + 3 tips + formulario).
- Formulario nombre / correo / mensaje con: shake 400 ms si hay campos vacíos (como el prototipo), estado de éxito tipo terminal "VAULT-OS // TERMINAL" con `GRACIAS, {NOMBRE}.` y botón "ENVIAR OTRO MENSAJE".
- Envío real vía **Resend** desde una Server Action (`app/acerca/actions.ts`): validación en servidor, `reply_to` = correo del usuario.
- Estado de envío (botón deshabilitado "ENVIANDO…") y estado de error en tono terminal (`[ERROR] …`) con opción de reintentar sin perder lo escrito.
- Honeypot oculto anti-spam.
- Link "Acerca de" (`/acerca`) en el nav desktop y panel móvil, activo solo en `/acerca`.
- Animación de entrada `reveal` (reutiliza `components/home/reveal.tsx` de SPEC 02).
- Estilos de about/contact de `references/home-about/styles.css` anexados a `app/globals.css`.
- Variables de entorno `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` documentadas en `.env.example`.
- Metadata de la página ("Acerca de").

**Out of scope (para futuros specs):**

- Rate limiting por IP (en memoria no es fiable en serverless).
- Captcha / Turnstile.
- Guardar mensajes en BD o bandeja de administración.
- Correo de confirmación/auto-respuesta al usuario.
- Verificar dominio propio en Resend (se documenta, no se configura aquí).
- Tests automatizados (no hay runner).
- Cambios de copy respecto a `about.jsx` (incluido "RESPUESTA EN 24-48H").

## Data model

```ts
// lib/contact.ts  (importable desde cliente y servidor)
export interface ContactInput {
  name: string;   // 1–60 chars tras trim
  email: string;  // formato email, máx 120
  msg: string;    // 1–2000 chars tras trim
}

export type ContactResult =
  | { ok: true; name: string }
  | { ok: false; error: "VALIDATION" | "SEND_FAILED" | "CONFIG" };

export const CONTACT_LIMITS = { name: 60, email: 120, msg: 2000 } as const;
export function validateContact(input: ContactInput): boolean;
```

```ts
// app/acerca/actions.ts  ("use server")
export async function sendContact(formData: FormData): Promise<ContactResult>;
// Campos de FormData: name, email, msg, website (honeypot; debe llegar vacío)
```

Convenciones:

- Honeypot lleno → devolver `{ ok: true, name }` sin llamar a Resend (el bot no aprende).
- Falta `RESEND_API_KEY` / `CONTACT_TO_EMAIL` / `CONTACT_FROM_EMAIL` → `{ ok: false, error: "CONFIG" }`; el cliente muestra el mismo mensaje de error genérico y el detalle va a `console.error` del servidor.
- Asunto del correo: `[ARCADE VAULT] Mensaje de {name}`. Cuerpo en texto plano con nombre, correo y mensaje. Sin HTML interpolado (evita inyección).
- Nuevas variables (`.env.local`, no se commitea):

  ```
  RESEND_API_KEY=
  CONTACT_TO_EMAIL=          # dónde llegan los mensajes
  CONTACT_FROM_EMAIL=        # dev: onboarding@resend.dev (solo entrega al email de la cuenta Resend)
  ```

- No hay persistencia en cliente ni servidor.

## Implementation plan

1. Instalar `resend` (`npm i resend`) y crear `.env.example` con las 3 variables; confirmar que `.env*.local` está en `.gitignore`. Verificar: `npm run build`.
2. Anexar a `app/globals.css` las clases de about/contact de `references/home-about/styles.css` (`about-*`, `highlight*`, `hl-*`, `about-divider`/`div-*`, `contact-*`, `tip*`, `terminal-success`/`term-*`, `shake`, textarea de `.field`). Comparar con `diff` y no tocar clases compartidas existentes; si cambian, parar y decidir. Verificar: build y pantallas de SPEC 01/02 sin cambios visuales.
3. Crear `lib/contact.ts` (tipos, límites, `validateContact`). Verificar: `tsc --noEmit`.
4. Crear `app/acerca/actions.ts` con `sendContact`: lee env, valida con `validateContact`, honeypot, `resend.emails.send` con `replyTo`, mapea errores a `ContactResult`. Verificar: `npm run build` (la key nunca aparece en el bundle cliente).
5. Crear `components/about/highlight-icon.tsx` (3 SVG pixel) y `components/about/contact-form.tsx` (client: `useState`, shake, estados `idle | sending | sent | error`, llama a `sendContact`). Verificar: lint y tipos.
6. Crear `app/acerca/page.tsx` (Server Component) con hero, divisor y contacto envueltos en `Reveal`; metadata "Acerca de". Verificar: `/acerca` responde 200 y es visualmente igual al prototipo.
7. Agregar "Acerca de" a `components/nav.tsx` (desktop + móvil, estado activo por `pathname === "/acerca"`). Verificar: link navega y marca activo.
8. Verificación end-to-end con `RESEND_API_KEY` real y Playwright (capturas en `.playwright-screenshots/`, borrar al terminar): envío exitoso llega a la bandeja, error simulado (key inválida) muestra estado de error.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/acerca` responde 200 y muestra, en orden: hero con misión, 3 highlights, divisor, intro de contacto con 3 tips, formulario.
- [ ] Textos de la página son idénticos a `about.jsx`.
- [ ] Enviar con algún campo vacío (tras trim) no llama a la Server Action y aplica la clase `shake` ~400 ms.
- [ ] Con datos válidos y env configuradas, llega un correo a `CONTACT_TO_EMAIL` con asunto `[ARCADE VAULT] Mensaje de {nombre}`, `Reply-To` = correo del usuario y el mensaje en el cuerpo.
- [ ] Tras éxito se muestra la terminal con `MENSAJE RECIBIDO… GRACIAS, {NOMBRE EN MAYÚSCULAS}.`; "ENVIAR OTRO MENSAJE" vuelve al formulario vacío.
- [ ] Durante el envío el botón está deshabilitado y dice "ENVIANDO…"; no se puede enviar doble.
- [ ] Con `RESEND_API_KEY` inválida o ausente se muestra un mensaje `[ERROR]` en estilo terminal, los campos conservan lo escrito y se puede reintentar.
- [ ] Email con formato inválido o mensaje > 2000 chars es rechazado en el servidor (`VALIDATION`) aunque se evada la validación del cliente.
- [ ] Con el honeypot (`website`) lleno, la acción devuelve éxito y no se envía correo.
- [ ] `RESEND_API_KEY` no aparece en el bundle cliente (`.next/static`) ni en el HTML.
- [ ] Nav muestra "Acerca de" en desktop y panel móvil, activo solo en `/acerca`; los demás links siguen como en SPEC 02.
- [ ] Las secciones con `reveal` aparecen al hacer scroll; con `prefers-reduced-motion: reduce` son visibles sin animación.
- [ ] A 390 px de ancho no hay scroll horizontal y `contact-grid` colapsa a 1 columna.
- [ ] Sin errores ni warnings de hidratación en consola en `/acerca`.

## Decisiones

- **Sí:** Server Action. API key solo en servidor, sin endpoint público extra.
- **No:** Route Handler `/api/contacto`. Superficie adicional sin consumidores.
- **Sí:** ruta `/acerca` (español, como `/biblioteca` y `/salon`) y link en el nav. SPEC 02 lo dejó explícitamente para este spec.
- **No:** `/about`. Rompe la convención de rutas en español.
- **Sí:** destino y remitente por env vars. Cambiar el buzón no requiere deploy de código y el correo no queda en el repo.
- **Sí:** `onboarding@resend.dev` como remitente en desarrollo; dominio propio verificado queda como paso de producción fuera de este spec.
- **Sí:** `Reply-To` = correo del usuario; `From` siempre el remitente verificado (no se puede falsificar `From`).
- **Sí:** validación en servidor + honeypot. Cubre abuso básico sin dependencias.
- **No:** rate limit en memoria. No es fiable en serverless; si hace falta va en spec aparte (Upstash u otro).
- **Sí:** correo en texto plano. Evita inyectar HTML con contenido del usuario.
- **Sí:** mantener el shake de campos vacíos del prototipo como validación de cliente; el servidor es la validación autoritativa.
- **Sí:** anexar CSS a `app/globals.css`. Mantiene la convención de SPEC 01/02.
- **Sí:** página `/acerca` como Server Component; solo el formulario (y `Reveal`) son client.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `onboarding@resend.dev` solo entrega al email dueño de la cuenta Resend | `CONTACT_TO_EMAIL` debe ser ese email en desarrollo; documentarlo en `.env.example` |
| Sin dominio verificado los correos no salen en producción | Fuera de scope; documentado como paso de despliegue |
| `cacheComponents` / modelo de rendering de Next 16 afecta Server Actions y lectura de env | Leer `node_modules/next/dist/docs/` (Server Actions, forms) antes de codificar |
| Abuso/spam sin rate limit | Honeypot + validación + límites de longitud; rate limit/captcha en spec futuro |
| Clases compartidas de `references/home-about/styles.css` difieren de `app/globals.css` (p. ej. `.field` sin `textarea`) | Paso 2: `diff` y portar solo lo nuevo; extender `.field` con `textarea` sin alterar `input` |
| Error de Resend filtra detalles al cliente | La acción devuelve solo códigos (`SEND_FAILED`/`CONFIG`); detalle solo en `console.error` del servidor |
| Nombre del usuario en el asunto permite inyección de cabeceras | Quitar saltos de línea del nombre antes de armar el asunto; la librería de Resend envía por API JSON, no SMTP crudo |

## Qué **no** está en este spec

- Rate limiting, captcha o anti-abuso avanzado.
- Almacenamiento de mensajes o panel de administración.
- Auto-respuesta al usuario.
- Configuración del dominio propio en Resend.
- Cambios de copy o diseño respecto a `about.jsx`.
- Tests automatizados.

Cada uno, si llega, va en su propio spec.
