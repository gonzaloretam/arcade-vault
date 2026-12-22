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

## Configuración

El formulario de contacto de `/about` envía correos con [Resend](https://resend.com). Copia la plantilla y completa los valores:

```bash
cp .env.template .env.local
```

| Variable         | Descripción                                                                      |
| ---------------- | -------------------------------------------------------------------------------- |
| `RESEND_API_KEY` | API key creada en https://resend.com/api-keys                                    |
| `CONTACT_FROM`   | Remitente. En desarrollo: `Arcade Vault <onboarding@resend.dev>`                 |
| `CONTACT_TO`     | Destinatario. Con el remitente sandbox debe ser el email de tu cuenta de Resend  |

- El sandbox `onboarding@resend.dev` solo entrega al email de la cuenta Resend; con otro destinatario responde 403.
- Antes de publicar, verifica un dominio en Resend y cambia `CONTACT_FROM`.
- Sin estas variables la app compila y funciona, pero el formulario muestra un error al enviar.

# hola mundo
