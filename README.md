## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

## Usa Spec Driven Design

Basado en /spec y /spec-impl

Siguiendo las buenas practicas recomendadas aquí:
https://github.com/Klerith/fernando-skills

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```

## Agregar un juego

Empieza con `/add-game <juego>` en Claude Code: genera la spec del juego, con o sin código previo en `references/templates/started-games/`. Al aprobarla, `/spec-impl-game` la implementa siguiendo estos pasos y luego lanza los agentes `skin-designer` y `mobile-porter`, que revisan skins y móvil. Como alternativa, el agente `game-jam` recibe un tema o un juego y escribe 2 o 3 specs por etapas en `specs/game-jam/<id>/`, sin hacer preguntas.

Cada juego vive en `games/<id>/`, donde `<id>` es su `id` en `lib/games.ts`. `games/asteroids/` sirve de ejemplo.

1. Crea `games/<id>/` con el motor en TypeScript, sin React. Guarda todo el estado dentro de `create`.
2. Exporta un `GameModule` (contrato en `games/types.ts`) desde `games/<id>/index.ts`: medidas, `initialHud` (el HUD antes de empezar; sin `lives` si el juego no usa vidas), controles de teclado, controles táctiles (`touch`) y `create`.
3. Regístralo en `games/registry.ts`:

   ```ts
   snake: () => import("@/games/snake").then((m) => m.snake),
   ```

4. Crea una migración que lo inserte en la tabla `games` y aplícala. Sin esa fila, guardar una puntuación da error:

   ```sql
   insert into public.games (id, title, max_score)
   values ('snake', 'Snake', 1000000);
   ```

   `max_score` es la puntuación más alta que acepta la base: elige un valor que ninguna partida legítima supere.

El reproductor aporta la pantalla de inicio, el HUD, la pausa (botón, tecla P y pérdida de foco) y el fin de partida. Los juegos sin registrar aparecen como PRÓXIMAMENTE, con una animación de `components/previews/` en su página.

El motor debe:

- Llamar a `onHud` solo cuando cambie un valor y a `onGameOver` una vez por partida.
- Detener el bucle, quitar los listeners y olvidar las teclas pulsadas en `pause` y `destroy`.
- Soportar varias llamadas a `destroy`: Strict Mode monta dos veces en desarrollo.

### Controles táctiles

En dispositivos con puntero principal táctil, el reproductor cubre toda la ventana durante la partida y muestra los controles que declara el juego. El motor recibe acciones, no teclas, y no sabe de dónde vienen. Para agregarlos, declara `touch` en el `GameModule`, con uno de estos tipos:

- `type: "buttons"`: botonera en pantalla. Cada botón indica su `slot` (`up`, `down`, `left` y `right` forman la cruceta; `primary` y `secondary` son las acciones), la `action` que recibe el motor, el `text` visible y el `label` accesible. Ejemplo: `games/asteroids/`.
- `type: "drag"`: arrastrar en cualquier parte de la pantalla, menos el HUD. Un toque corto envía `tapAction`. Ejemplo: `games/arkanoid/`.

En ambos, `hints` son las instrucciones que reemplazan a `controls` en la pantalla de inicio. Sin `touch`, el juego avisa que requiere teclado.

El motor debe:

- Implementar `press(action)` y `release(action)` y, con `type: "drag"`, también `drag(dx)`, en unidades lógicas del canvas.
- Traducir cada tecla a una acción y usar la misma lógica para el teclado y el táctil.
- Ignorar las acciones desconocidas y las que lleguen sin una partida en curso.
- Olvidar las acciones mantenidas en `pause` y `destroy`.

### Skins

Un juego puede ofrecer varios aspectos, que se eligen en la pantalla de inicio o en el HUD, también durante la partida. Para agregarlos:

- Declara `skins` en el `GameModule`, con al menos `clasico`, `neon` y `retro`. `clasico` es la skin por defecto. Sin `skins`, el selector no aparece.
- El motor recibe el `id` elegido como tercer parámetro de `create` y busca sus valores en `games/<id>/skins.ts`. Ejemplo: `games/asteroids/skins.ts`.
- El motor implementa `setSkin(id)`: cambia el aspecto sin alterar la partida y, en pausa, redibuja el cuadro. Con eso el selector del HUD funciona sin tocar la interfaz.
- Una skin solo cambia el aspecto, nunca la jugabilidad.
- La preferencia se guarda en `localStorage`, en `av:v1:skin:<id>`. No cambies el `id` de una skin ya publicada.

## Configuración

El formulario de contacto de `/about` envía correos con [Resend](https://resend.com). Copia la plantilla y completa los valores:

```bash
cp .env.template .env.local
```

| Variable         | Descripción                                                                     |
| ---------------- | ------------------------------------------------------------------------------- |
| `RESEND_API_KEY` | API key creada en https://resend.com/api-keys                                   |
| `CONTACT_FROM`   | Remitente. En desarrollo: `Arcade Vault <onboarding@resend.dev>`                |
| `CONTACT_TO`     | Destinatario. Con el remitente sandbox debe ser el email de tu cuenta de Resend |

- El sandbox `onboarding@resend.dev` solo entrega al email de la cuenta Resend; con otro destinatario responde 403.
- Antes de publicar, verifica un dominio en Resend y cambia `CONTACT_FROM`.
- Sin estas variables la app compila y funciona, pero el formulario muestra un error al enviar.

### Supabase (autenticación)

| Variable                               | Descripción                                              |
| -------------------------------------- | -------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL del proyecto                                         |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave `sb_publishable_...`. Nunca usar una clave secreta |

Ambas están en el dashboard de [Supabase](https://supabase.com/dashboard), botón **Connect**. Sin ellas la app funciona en modo invitado.

Pasos manuales en el dashboard, sección **Authentication**:

1. **URL Configuration**: Site URL `http://localhost:3000` y Redirect URL `http://localhost:3000/auth/callback`.
2. **Sign In / Providers > Email**: activar la confirmación de email y poner 8 como largo mínimo de contraseña.
3. **Emails > Confirm signup**: el enlace de la plantilla debe ser:

   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email"
     >Confirmar cuenta</a
   >
   ```

4. **Google**: en [Google Cloud](https://console.cloud.google.com/auth/clients) crear un cliente OAuth de tipo aplicación web, con origen autorizado `http://localhost:3000` y URI de redirección `https://<ref>.supabase.co/auth/v1/callback`.
5. **GitHub**: en [Developer settings](https://github.com/settings/developers) crear una OAuth App con Homepage URL `http://localhost:3000` y callback `https://<ref>.supabase.co/auth/v1/callback`.
6. **Sign In / Providers**: activar Google y GitHub, y cargar el Client ID y el Client Secret de cada uno. Los secretos van solo en Supabase, no en `.env.local`.

`<ref>` es el identificador del proyecto: el subdominio de `NEXT_PUBLIC_SUPABASE_URL`.

- El correo incluido en Supabase tiene límites muy bajos. Antes de publicar, configura un SMTP propio.
- Al publicar, cambia la Site URL y agrega la Redirect URL del dominio real.
- Si no se puede editar la plantilla, el enlace por defecto también funciona, pero solo si se abre en el mismo navegador del registro.

### Supabase (base de datos)

El ranking usa las tablas `games`, `profiles` y `scores`, y las vistas `leaderboard` y `top_players`. El esquema está en `supabase/migrations/`. En un proyecto nuevo, aplícalo con la [CLI de Supabase](https://supabase.com/docs/guides/local-development/cli/getting-started):

```bash
npx supabase link --project-ref <ref>
npx supabase db push
```

Después de cada migración, regenera los tipos. `lib/supabase/database.types.ts` no se edita a mano:

```bash
npx supabase gen types typescript --project-id <ref> --schema public > lib/supabase/database.types.ts
npx prettier --write lib/supabase/database.types.ts
```

- Cada usuario tiene un perfil público con su nombre, creado por un trigger al registrarse. El email no se expone.
- Con sesión, las puntuaciones van a Supabase. Las de invitados quedan en el navegador y no entran al ranking.
- Sin las variables de Supabase, los rankings muestran un error con opción de reintentar.
