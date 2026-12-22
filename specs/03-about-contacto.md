# SPEC 03 — Página "Acerca de" y formulario de contacto

> **Estado:** Implemented
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-22
> **Objetivo:** Implementar en `/about` la página de `references/templates/home-about/about.jsx`, con su formulario de contacto enviando un correo real al equipo mediante Resend.

## Por qué existe esta spec

La SPEC 02 dejó fuera "Acerca de" y su link en el navbar. En la plantilla el envío es simulado; aquí pasa a ser real. Es la primera pieza del proyecto con código de servidor, variables de entorno y un servicio externo.

## Alcance

**Dentro:**

- Página `/about` con textos, orden y aspecto de la plantilla:
  - **Hero:** kicker "▸ ACERCA DE", título "ACERCA DE ARCADE VAULT", párrafo de misión y 3 highlights con icono pixel SVG (HEART magenta, BROWSER cyan, PLANT green).
  - **Divisor:** dos barras y 24 píxeles parpadeantes, decorativo (`aria-hidden`).
  - **Contacto:** kicker "▸ CONTACTO", título "CONTÁCTANOS", subtítulo, 3 tips con LED y formulario NOMBRE / CORREO ELECTRÓNICO / MENSAJE con los placeholders de la plantilla.
  - **Éxito:** terminal "VAULT-OS // TERMINAL" con las líneas de la plantilla, el nombre en mayúsculas y botón "ENVIAR OTRO MENSAJE".
- Animación reveal en divisor y contacto.
- Link "Acerca de" (`/about`) al final de los links del navbar, desktop y móvil, con estado activo.
- Envío de un correo al equipo con Resend desde una Server Action.
- Estados que la plantilla no define:
  - **Enviando:** botón deshabilitado con texto "ENVIANDO…".
  - **Validación:** shake de la plantilla más mensaje de texto con el motivo.
  - **Error de envío:** mensaje en magenta sobre el botón; se conservan los datos y se puede reintentar.
- Anti-spam: honeypot y largo máximo por campo, validados en servidor.
- `.env.template` versionado y sección de configuración en `README.md`.

**Fuera de alcance (para futuras specs):**

- Contador "CRÉDITOS · 03" del navbar.
- Correo de confirmación al visitante.
- Verificación de dominio propio en Resend.
- Rate limit por IP y CAPTCHA.
- Guardar mensajes en base de datos.
- Plantillas de correo HTML o React Email.
- Tests automatizados.

## Modelo de datos

No se persiste nada: ni localStorage ni base de datos.

```ts
// lib/contact.ts — compartido entre cliente y servidor, sin secretos
export type ContactInput = {
  name: string;
  email: string;
  msg: string;
  website: string; // honeypot: siempre vacío para humanos
};

export type ContactResult = { ok: true } | { ok: false; error: string };

export const CONTACT_LIMITS = { name: 60, email: 254, msg: 2000 } as const;

// Devuelve el mensaje de error, o null si es válido. No evalúa el honeypot.
export function validateContact(input: ContactInput): string | null;
```

```ts
// app/about/actions.ts — "use server"
export async function sendContact(input: ContactInput): Promise<ContactResult>;
```

Variables de entorno, solo servidor (sin prefijo `NEXT_PUBLIC_`):

| Variable         | Valor en desarrollo                                  |
| ---------------- | ---------------------------------------------------- |
| `RESEND_API_KEY` | API key de Resend                                    |
| `CONTACT_FROM`   | `Arcade Vault <onboarding@resend.dev>`               |
| `CONTACT_TO`     | Email de la cuenta Resend (única opción con sandbox) |

Validación, aplicada tras `trim()`:

| Caso                         | Mensaje                                           |
| ---------------------------- | ------------------------------------------------- |
| Algún campo vacío            | "COMPLETA TODOS LOS CAMPOS."                      |
| Email con formato inválido   | "EL CORREO ELECTRÓNICO NO ES VÁLIDO."             |
| Algún campo supera su límite | "EL TEXTO SUPERA EL LARGO PERMITIDO."             |
| Falla Resend o configuración | "NO PUDIMOS ENVIAR TU MENSAJE. INTENTA DE NUEVO." |

Formato del correo:

- `from`: `CONTACT_FROM`. `to`: `CONTACT_TO`. `replyTo`: email del visitante.
- `subject`: `[Arcade Vault] Mensaje de <nombre>`, con saltos de línea del nombre reemplazados por espacios.
- `text`: nombre, email y mensaje en texto plano. Sin `html`.

Convenciones de `sendContact`:

- Trata la entrada como no confiable: comprueba que cada campo sea string y repite `validateContact` en servidor.
- Honeypot con contenido: devuelve `{ ok: true }` sin llamar a Resend.
- Lee las variables de entorno y crea el cliente Resend dentro de la función, no al cargar el módulo.
- El SDK devuelve `{ data, error }`: comprobar `error`, además de capturar excepciones.
- Registra el detalle del fallo con `console.error` en servidor, sin el contenido del mensaje. Al cliente solo llega el mensaje genérico.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/`: `getting-started/mutating-data.md`, `guides/forms.md`, `guides/environment-variables.md` y `api-reference/directives/use-server.md`.
2. Portar a `app/globals.css` el bloque "ABOUT PAGE" de `references/templates/home-about/styles.css`, más `.field`, `.btn.press` y el estilo ghost como `.btn-ghost`. Mapear variables a las existentes (`--cyan` → `--cy`, `--magenta` → `--mg`, `--green` → `--gr`, `--pixel` → `--font-pixel`, etc.), usar `.btn-xl` para el botón y no redefinir `.reveal` ni `@keyframes blink`. Cubrir las animaciones nuevas en `prefers-reduced-motion`.
3. Crear `components/about/HighlightIcon.tsx` (server, 3 SVG) y `app/about/page.tsx` con `metadata`, hero, divisor e intro de contacto. Reutilizar `components/home/Reveal.tsx`, agregándole una prop opcional `ariaHidden` para el divisor. Verificar `/about` en el navegador.
4. Agregar "Acerca de" a `LINKS` en `components/Navbar.tsx`.
5. Crear `lib/contact.ts` con tipos, límites y `validateContact`.
6. Instalar `resend`. Crear `.env.template` con las 3 variables sin valores secretos, agregar `!.env.template` a `.gitignore` y documentar la configuración en `README.md`.
7. Crear `app/about/actions.ts` con `sendContact`.
8. Crear `components/about/ContactForm.tsx` (cliente) e integrarlo en la página:
   - Inputs controlados, `noValidate` en el form y envío con `useTransition` llamando a `sendContact`.
   - `label` asociado a cada campo, `maxLength` según `CONTACT_LIMITS` y mensajes de error con `role="alert"`.
   - Honeypot `website` oculto por CSS fuera de pantalla, con `tabIndex={-1}`, `autoComplete="off"` y contenedor `aria-hidden`.
   - Terminal de éxito con `role="status"`; "ENVIAR OTRO MENSAJE" vuelve al formulario vacío.

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores, también sin `.env.local`.
- [ ] `/about` muestra "ACERCA DE ARCADE VAULT", 3 highlights, el divisor y "CONTÁCTANOS", con los textos de la plantilla.
- [ ] El navbar muestra "Acerca de" en desktop y en el menú ☰; está activo solo en `/about`.
- [ ] El navbar no muestra contador de créditos.
- [ ] Enviar con un campo vacío sacude el formulario, muestra "COMPLETA TODOS LOS CAMPOS." y no envía correo.
- [ ] Enviar con email "abc" muestra "EL CORREO ELECTRÓNICO NO ES VÁLIDO." y no envía correo.
- [ ] Durante el envío el botón está deshabilitado y dice "ENVIANDO…".
- [ ] Con las variables configuradas, un envío válido llega a `CONTACT_TO` con nombre, email y mensaje.
- [ ] Responder ese correo se dirige al email escrito en el formulario.
- [ ] Un envío válido con nombre "neo" muestra la terminal con "GRACIAS, NEO."
- [ ] "ENVIAR OTRO MENSAJE" vuelve al formulario con los campos vacíos.
- [ ] Con `RESEND_API_KEY` ausente o inválida aparece el error de envío, se conservan los datos y no se muestra la terminal.
- [ ] `sendContact` con `website` no vacío devuelve `{ ok: true }` y no envía correo.
- [ ] `sendContact` con un mensaje de 2001 caracteres devuelve `ok: false` y no envía correo.
- [ ] El valor de `RESEND_API_KEY` no aparece en `.next/static` tras el build.
- [ ] `git status` lista `.env.template` y no lista `.env.local`.
- [ ] Con `prefers-reduced-motion: reduce` no hay reveal, parpadeo ni shake.
- [ ] A ≤760px la página se ve en una columna sin scroll horizontal.
- [ ] No aparecen errores de hidratación en la consola.

## Decisiones

- **Sí:** ruta `/about`. Decisión del usuario; el label visible sigue en español.
- **Sí:** Server Action para el envío. El único consumidor es el formulario propio y la API key queda en servidor.
- **No:** Route Handler `/api/contact`. No hay clientes externos que lo necesiten.
- **Sí:** SDK oficial `resend`. Tipado y manejo de errores incluidos.
- **Sí:** remitente sandbox `onboarding@resend.dev`. Permite probar sin dominio propio; se cambia por variable de entorno.
- **Sí:** un solo correo, al equipo, con `replyTo` del visitante. Se responde directo desde el cliente de correo.
- **No:** confirmación al visitante. Requiere dominio verificado y permitiría enviar correos a terceros.
- **Sí:** correo en texto plano. Evita escapar HTML de contenido no confiable.
- **Sí:** honeypot y límites de largo. Frenan bots simples sin servicios extra.
- **No:** rate limit en memoria. No se comparte entre instancias y se pierde al reiniciar.
- **Sí:** mensaje de validación además del shake. Desviación acordada de la plantilla, por accesibilidad.
- **Sí:** error de envío dentro del formulario. El usuario no pierde lo escrito.
- **No:** contador de créditos. Es decorativo y no existe un sistema de créditos.
- **Sí:** variables de color y fuentes existentes en vez de las de la plantilla. Mantiene coherencia con SPEC 01 y 02.

## Riesgos

| Riesgo                                                                       | Mitigación                                                                             |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| El sandbox solo entrega al email de la cuenta Resend (403 con otros)         | `CONTACT_TO` debe ser ese email; documentarlo en `README.md` y `.env.template`.        |
| Un ataque dirigido agota la cuota de Resend                                  | Aceptado en esta spec. Rate limit o CAPTCHA van en otra si ocurre.                     |
| El sandbox no es apto para producción                                        | Verificar un dominio en Resend y cambiar `CONTACT_FROM` antes de publicar.             |
| Clases genéricas de la plantilla (`.field`, `.highlight`, `.dot`) colisionan | Revisar colisiones en el paso 2 y limitar los selectores a `.about` cuando haga falta. |
| Autocompletado del navegador llena el honeypot y descarta un mensaje real    | `autoComplete="off"` y campo fuera de pantalla sin foco.                               |

## Qué **no** entra en esta spec

- Contador de créditos.
- Correo de confirmación al visitante.
- Dominio propio en Resend.
- Rate limit y CAPTCHA.
- Persistencia de mensajes.
- Correos HTML.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
