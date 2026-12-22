export type User = { name: string };

export const AUTH_LIMITS = { username: 12, passwordMin: 8 } as const;

/** Orden: registro con email, GitHub, Google. */
const NAME_KEYS = ["username", "user_name", "full_name", "name"] as const;

/** Nombre visible. Nunca usa el email, porque el nombre es público. */
export function getDisplayName(metadata: Record<string, unknown>): string {
  for (const key of NAME_KEYS) {
    const value = metadata[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim().toUpperCase().slice(0, AUTH_LIMITS.username);
    }
  }
  return "JUGADOR";
}

export const AUTH_SIGNUP_OK = "REVISA TU CORREO PARA CONFIRMAR TU CUENTA.";

const ERROR_MESSAGES = new Map([
  ["invalid_credentials", "CORREO O CONTRASEÑA INCORRECTOS."],
  ["email_not_confirmed", "CONFIRMA TU CORREO ANTES DE ENTRAR."],
  [
    "weak_password",
    `LA CONTRASEÑA DEBE TENER AL MENOS ${AUTH_LIMITS.passwordMin} CARACTERES.`,
  ],
  ["over_email_send_rate_limit", "DEMASIADOS INTENTOS. ESPERA UNOS MINUTOS."],
  // Códigos propios de /auth?error=…
  ["confirm", "EL ENLACE NO ES VÁLIDO O EXPIRÓ."],
  ["oauth", "NO PUDIMOS INICIAR SESIÓN CON ESE PROVEEDOR."],
]);

/** Mensaje para un código de Supabase Auth o de `/auth?error=`. */
export function authErrorMessage(code: string | undefined): string {
  return (
    ERROR_MESSAGES.get(code ?? "") ??
    "NO PUDIMOS CONECTAR CON EL SERVIDOR. INTENTA DE NUEVO."
  );
}
