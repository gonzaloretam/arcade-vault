# SPEC 04 — Supabase: configuración y autenticación real

> **Estado:** Implemented
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-22
> **Objetivo:** Conectar la app con Supabase y reemplazar la sesión simulada de `/auth` por autenticación real con email, Google y GitHub.

## Por qué existe esta spec

La SPEC 01 simuló la sesión en localStorage: cualquier nombre inicia sesión y la contraseña se ignora. Esta spec deja Supabase configurado y usa la autenticación como primera integración real, porque prueba la conexión completa sin necesitar tablas. Perfiles, puntuaciones y ranking llegarán después sobre usuarios reales.

## Alcance

**Dentro:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Variables de entorno públicas de Supabase, documentadas en `.env.template` y `README.md`.
- Clientes de Supabase para navegador y servidor, con la sesión en cookies.
- `proxy.ts` en la raíz para refrescar la sesión.
- Registro con usuario, email y contraseña, con confirmación por correo obligatoria.
- Inicio de sesión con email y contraseña.
- Inicio de sesión con Google y GitHub.
- Cierre de sesión desde el botón "👤 NOMBRE" del navbar.
- Rutas `/auth/confirm` (enlace del correo) y `/auth/callback` (retorno de OAuth).
- Estados nuevos en `/auth`: enviando, error y "revisa tu correo".
- Navbar, reproductor y Salón de la Fama leen el usuario real.
- App funcional como invitado cuando faltan las variables o Supabase no responde.
- Guía en `README.md` de la configuración manual del dashboard, Google y GitHub.

**Fuera de alcance (para futuras specs):**

- **Recuperación de contraseña. Pendiente: hoy no existe y falta incluirla.**
- Tablas, migraciones SQL, políticas RLS y tipos generados de la base.
- Tabla de perfiles, nombre de usuario único y edición de perfil.
- Puntuaciones y ranking en Supabase; siguen en localStorage más el seed.
- Realtime y Edge Functions.
- Botón para reenviar el correo de confirmación.
- SMTP propio para producción.
- Rutas protegidas; toda la app sigue abierta a invitados.
- Tests automatizados.

## Modelo de datos

No se crean tablas. Los usuarios viven en Supabase Auth (`auth.users`) y el nombre en `user_metadata`.

Variables de entorno:

| Variable                               | Valor                               |
| -------------------------------------- | ----------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL del proyecto                    |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave `sb_publishable_...`, pública |

`SUPABASE_DB_PASSWORD` ya está en `.env.template`. La app no la usa y esta spec no la modifica.

```ts
// lib/supabase/env.ts — null si falta alguna variable
export function getSupabaseEnv(): { url: string; key: string } | null;

// lib/supabase/client.ts — navegador; null sin configuración
export function createClient(): SupabaseClient | null;

// lib/supabase/server.ts — route handlers; null sin configuración
export async function createClient(): Promise<SupabaseClient | null>;
```

```ts
// lib/auth.ts — compartido, sin secretos
export type User = { name: string }; // se mueve desde lib/storage.ts

export const AUTH_LIMITS = { username: 12, passwordMin: 8 } as const;

export function getDisplayName(metadata: Record<string, unknown>): string;
export function authErrorMessage(code: string | undefined): string;

// lib/use-user.ts — cliente, basado en onAuthStateChange
export function useUser(): User | null;
```

`getDisplayName` usa el primer valor de texto no vacío, en este orden:

1. `username`: registro con email.
2. `user_name`: GitHub.
3. `full_name` y luego `name`: Google.
4. `"JUGADOR"`: último recurso. Nunca se usa el email, porque el nombre es visible.

El resultado pasa por `trim()`, mayúsculas y recorte a 12 caracteres.

Mensajes de `/auth`:

| Caso                                     | Mensaje                                                        |
| ---------------------------------------- | -------------------------------------------------------------- |
| `invalid_credentials`                    | "CORREO O CONTRASEÑA INCORRECTOS."                             |
| `email_not_confirmed`                    | "CONFIRMA TU CORREO ANTES DE ENTRAR."                          |
| `weak_password`                          | "LA CONTRASEÑA DEBE TENER AL MENOS 8 CARACTERES."              |
| `over_email_send_rate_limit`             | "DEMASIADOS INTENTOS. ESPERA UNOS MINUTOS."                    |
| `/auth?error=confirm`                    | "EL ENLACE NO ES VÁLIDO O EXPIRÓ."                             |
| `/auth?error=oauth`                      | "NO PUDIMOS INICIAR SESIÓN CON ESE PROVEEDOR."                 |
| Sin configuración, sin red u otro código | "NO PUDIMOS CONECTAR CON EL SERVIDOR. INTENTA DE NUEVO."       |
| Registro aceptado                        | "REVISA TU CORREO PARA CONFIRMAR TU CUENTA." (`role="status"`) |

Convenciones:

- En servidor la identidad se valida con `getClaims()`, nunca con `getSession()`.
- La clave `av:v1:user` deja de leerse y no se migra: era una sesión sin credenciales.
- Las claves `av:v1:scores:<gameId>` no cambian.
- No se usan `service_role` ni claves secretas de Supabase.

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/`: `api-reference/file-conventions/proxy.md`, `api-reference/file-conventions/route.md`, `api-reference/functions/cookies.md` y `api-reference/functions/use-search-params.md`. Contrastar con la guía SSR de Supabase, "Creating a Supabase client for SSR".
2. Instalar `@supabase/supabase-js` y `@supabase/ssr`. Agregar las dos variables a `.env.template`, separadas de la nota "Solo servidor". Completar `.env.local` con la URL y la clave publicable del proyecto.
3. Crear `lib/supabase/env.ts`, `lib/supabase/client.ts` y `lib/supabase/server.ts`. Referenciar cada variable como `process.env.NEXT_PUBLIC_...` literal, porque Next la reemplaza en el build.
4. Crear `proxy.ts`:
   - Crea un cliente por petición y llama a `getClaims()` inmediatamente después.
   - En `setAll`, copia las cookies a la petición y a la respuesta, y aplica a la respuesta los headers de caché recibidos.
   - Sin configuración o ante una excepción, deja pasar la petición.
   - `matcher` excluye `_next/static`, `_next/image`, favicon e imágenes.
5. Documentar en `README.md` y aplicar en los dashboards (pasos manuales del usuario):
   - Site URL `http://localhost:3000` y Redirect URL `http://localhost:3000/auth/callback`.
   - Confirmación de email activada y contraseña mínima de 8 caracteres.
   - Plantilla "Confirm signup" con enlace `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
   - Apps OAuth en Google y GitHub con callback `https://<ref>.supabase.co/auth/v1/callback`, y sus credenciales cargadas en Supabase.
6. Crear `lib/auth.ts` con el tipo, los límites, `getDisplayName` y `authErrorMessage`.
7. Crear las rutas de retorno. Ambas redirigen a `/games` si todo sale bien:
   - `app/auth/confirm/route.ts`: `verifyOtp` con `token_hash` y `type`. Si falla, `/auth?error=confirm`.
   - `app/auth/callback/route.ts`: `exchangeCodeForSession` con `code`. Si falla o el usuario cancela, `/auth?error=oauth`.
8. Crear `lib/use-user.ts` y, en el mismo paso, cambiar todo el flujo de sesión para que nunca convivan dos fuentes de usuario:
   - `components/AuthForm.tsx`: login con email y contraseña (`signInWithPassword`). Registro con usuario, email y contraseña (`signUp` con `options.data.username` y `emailRedirectTo` a `/auth/callback`). Botones sociales con `signInWithOAuth` y `redirectTo` a `/auth/callback`.
   - `components/Navbar.tsx`: logout con `signOut({ scope: "local" })` y navegación a `/`.
   - `Player`, `HallOfFame`, `Leaderboard` y `GameOverModal`: importar `useUser` y `User` desde los módulos nuevos.
   - `lib/storage.ts`: eliminar `User`, `getUser`, `setUser`, `useUser` y `USER_KEY`.
9. Completar los estados de `AuthForm`: botones deshabilitados y texto "CONECTANDO…" durante el envío, error con `role="alert"`, confirmación con `role="status"` y lectura de `?error=`. Envolver en `<Suspense>` lo que use `useSearchParams`.

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores, con y sin `.env.local`.
- [ ] Sin las variables de Supabase, todas las páginas cargan como invitado y enviar el login muestra "NO PUDIMOS CONECTAR CON EL SERVIDOR. INTENTA DE NUEVO."
- [ ] La pestaña INICIAR SESIÓN pide correo y contraseña; CREAR CUENTA pide usuario, correo y contraseña.
- [ ] El registro no se envía con una contraseña de 7 caracteres.
- [ ] Un registro válido muestra "REVISA TU CORREO PARA CONFIRMAR TU CUENTA." y crea el usuario en Supabase Auth.
- [ ] Entrar antes de confirmar muestra "CONFIRMA TU CORREO ANTES DE ENTRAR."
- [ ] El enlace del correo confirma la cuenta, lleva a `/games` y deja la sesión iniciada.
- [ ] Abrir ese enlace por segunda vez muestra "EL ENLACE NO ES VÁLIDO O EXPIRÓ."
- [ ] Entrar con contraseña incorrecta muestra "CORREO O CONTRASEÑA INCORRECTOS." y no inicia sesión.
- [ ] Una cuenta registrada con usuario "neo" muestra "👤 NEO" en el navbar y "NEO" en el HUD.
- [ ] Google y GitHub inician sesión y muestran el nombre del proveedor, en mayúsculas y con 12 caracteres como máximo.
- [ ] Cancelar el permiso en el proveedor vuelve a `/auth` con "NO PUDIMOS INICIAR SESIÓN CON ESE PROVEEDOR."
- [ ] Durante el envío los botones están deshabilitados.
- [ ] La sesión persiste al recargar y tras cerrar y abrir el navegador.
- [ ] El botón "👤 NOMBRE" cierra la sesión, lleva a `/` y el navbar muestra "Iniciar Sesión" también tras recargar.
- [ ] Crear a mano `av:v1:user` en localStorage no inicia sesión.
- [ ] JUGAR COMO INVITADO sigue llevando a `/games` sin sesión.
- [ ] Un puntaje guardado con sesión aparece con el nombre del usuario y resaltado en el Salón de la Fama.
- [ ] Los puntajes guardados antes de esta spec siguen visibles.
- [ ] `git status` no lista `.env.local`, y ninguna clave secreta aparece en `.next/static`.
- [ ] No aparecen errores de hidratación en la consola.

## Decisiones

- **Sí:** incluir la autenticación junto a la configuración. Decisión del usuario; además prueba la conexión y da sentido al proxy.
- **No:** ruta de health check. El login ya verifica la integración completa.
- **Sí:** `@supabase/ssr` con cookies. El servidor podrá conocer al usuario en las próximas specs.
- **No:** solo `supabase-js`. Guarda la sesión en localStorage y el servidor no la ve.
- **Sí:** iniciar sesión desde el cliente del navegador. `onAuthStateChange` actualiza la interfaz y las páginas siguen prerenderizadas.
- **No:** leer la sesión en `app/layout.tsx`. Haría depender de cookies a todas las páginas, sin necesidad todavía.
- **Sí:** `proxy.ts`. En esta versión de Next, `middleware.ts` está obsoleto.
- **Sí:** clave publicable `sb_publishable_...`. Supabase la recomienda sobre la `anon` heredada.
- **Sí:** login con email en vez de usuario. Es el flujo nativo; buscar emails por usuario exigiría una clave secreta.
- **Sí:** confirmación de correo obligatoria. Evita cuentas con emails ajenos.
- **Sí:** nombre tomado del proveedor en OAuth. Evita una pantalla extra.
- **Sí:** nombre en `user_metadata`. Es suficiente sin tablas, pero el usuario puede modificarlo: no sirve para permisos.
- **Sí:** contraseña mínima de 8 caracteres. El formulario aceptaba 4 y Supabase exige al menos 6.
- **Sí:** logout solo del dispositivo actual. El valor por defecto de Supabase cierra todas las sesiones.
- **Sí:** degradar a invitado ante fallos. Mismo criterio que Resend en la SPEC 03.
- **No:** parámetro `next` en las rutas de retorno. El destino fijo evita redirecciones abiertas.
- **No:** tipos generados. Sin tablas estarían vacíos; `supabase-js` ya incluye los de Auth.
- **Sí, para la spec de base de datos:** SQL versionado en `supabase/migrations/` y aplicado por MCP. Acordado con el usuario; aquí no se crea la carpeta.

## Riesgos

| Riesgo                                                             | Mitigación                                                                                                                |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| El correo incluido en Supabase tiene límites muy bajos             | Probar con pocas cuentas y emails del equipo. Configurar SMTP propio antes de publicar.                                   |
| La plantilla del correo no se puede editar en el proyecto          | `emailRedirectTo` apunta a `/auth/callback`, que también completa el enlace por defecto si se abre en el mismo navegador. |
| Google o GitHub sin configurar: Supabase muestra su propio error   | Completar el paso 5 antes de probar los botones sociales.                                                                 |
| Dos usuarios con el mismo nombre comparten filas del ranking local | Aceptado: las puntuaciones aún son locales. Se resuelve con perfiles y nombre único.                                      |
| Un usuario olvida su contraseña y no puede recuperarla             | Pendiente en otra spec, prioritaria antes de publicar.                                                                    |
| Una respuesta con cookies de sesión queda en la caché de un CDN    | Aplicar en `proxy.ts` los headers de caché que entrega `setAll`.                                                          |
| Registrar un email existente parece exitoso                        | Comportamiento de Supabase para no revelar cuentas. Se muestra el mismo mensaje.                                          |

## Qué **no** entra en esta spec

- **Recuperación de contraseña: falta incluirla.**
- Tablas, migraciones, RLS y tipos generados.
- Perfiles y nombres únicos.
- Puntuaciones y ranking en Supabase.
- Realtime y Edge Functions.
- Reenvío del correo de confirmación y SMTP propio.
- Rutas protegidas.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
