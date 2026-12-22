/** Contrato del formulario de contacto: compartido entre cliente y servidor, sin secretos. */

export type ContactInput = {
  name: string;
  email: string;
  msg: string;
  /** Honeypot: siempre vacío para humanos. */
  website: string;
};

export type ContactResult = { ok: true } | { ok: false; error: string };

export const CONTACT_LIMITS = { name: 60, email: 254, msg: 2000 } as const;

export const CONTACT_SEND_ERROR =
  "NO PUDIMOS ENVIAR TU MENSAJE. INTENTA DE NUEVO.";

// Excluye separadores de cabecera (coma, <>, ;…) porque el valor se usa como replyTo.
const EMAIL_RE =
  /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\].]+(?:\.[^\s@<>(),;:"\\[\].]+)+$/;

/** Devuelve el mensaje de error, o null si es válido. No evalúa el honeypot. */
export function validateContact(input: ContactInput): string | null {
  const name = input.name.trim();
  const email = input.email.trim();
  const msg = input.msg.trim();

  if (!name || !email || !msg) return "COMPLETA TODOS LOS CAMPOS.";
  if (!EMAIL_RE.test(email)) return "EL CORREO ELECTRÓNICO NO ES VÁLIDO.";
  if (
    name.length > CONTACT_LIMITS.name ||
    email.length > CONTACT_LIMITS.email ||
    msg.length > CONTACT_LIMITS.msg
  ) {
    return "EL TEXTO SUPERA EL LARGO PERMITIDO.";
  }
  return null;
}
