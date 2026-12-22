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

Cada juego vive en `games/<id>/`, donde `<id>` es su `id` en `lib/games.ts`. `games/asteroids/` sirve de ejemplo.

1. Crea `games/<id>/` con el motor en TypeScript, sin React. Guarda todo el estado dentro de `create`.
2. Exporta un `GameModule` (contrato en `games/types.ts`) desde `games/<id>/index.ts`: medidas, controles y `create`.
3. Regístralo en `games/registry.ts`:

   ```ts
   tetris: () => import("@/games/tetris").then((m) => m.tetris),
   ```

El reproductor aporta la pantalla de inicio, el HUD, la pausa (botón, tecla P y pérdida de foco) y el fin de partida. Los juegos sin registrar muestran SIMULAR PARTIDA.

El motor debe:

- Llamar a `onHud` solo cuando cambie un valor y a `onGameOver` una vez por partida.
- Detener el bucle, quitar los listeners y olvidar las teclas pulsadas en `pause` y `destroy`.
- Soportar varias llamadas a `destroy`: Strict Mode monta dos veces en desarrollo.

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
