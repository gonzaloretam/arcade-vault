"use server";

import { Resend } from "resend";
import {
  CONTACT_SEND_ERROR,
  validateContact,
  type ContactInput,
  type ContactResult,
} from "@/lib/contact";

/** La action es un endpoint público: el tipo del argumento no garantiza nada en runtime. */
function isContactInput(input: unknown): input is ContactInput {
  if (typeof input !== "object" || input === null) return false;
  const i = input as Record<string, unknown>;
  return [i.name, i.email, i.msg, i.website].every(
    (v) => typeof v === "string",
  );
}

export async function sendContact(input: ContactInput): Promise<ContactResult> {
  if (!isContactInput(input)) return { ok: false, error: CONTACT_SEND_ERROR };

  // Honeypot: fingir éxito para no dar pistas al bot.
  if (input.website) return { ok: true };

  const invalid = validateContact(input);
  if (invalid) return { ok: false, error: invalid };

  const name = input.name.trim().replace(/[\r\n]+/g, " ");
  const email = input.email.trim();
  const msg = input.msg.trim();

  const { RESEND_API_KEY, CONTACT_FROM, CONTACT_TO } = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM || !CONTACT_TO) {
    console.error(
      "[contact] Faltan variables de entorno: RESEND_API_KEY, CONTACT_FROM o CONTACT_TO.",
    );
    return { ok: false, error: CONTACT_SEND_ERROR };
  }

  try {
    const { error } = await new Resend(RESEND_API_KEY).emails.send({
      from: CONTACT_FROM,
      to: CONTACT_TO,
      replyTo: email,
      subject: `[Arcade Vault] Mensaje de ${name}`,
      text: `Nombre: ${name}\nEmail: ${email}\n\n${msg}`,
    });
    if (error) {
      console.error(
        "[contact] Resend rechazó el envío:",
        error.name,
        error.message,
      );
      return { ok: false, error: CONTACT_SEND_ERROR };
    }
    return { ok: true };
  } catch (err) {
    console.error(
      "[contact] Error al enviar:",
      err instanceof Error ? err.message : "desconocido",
    );
    return { ok: false, error: CONTACT_SEND_ERROR };
  }
}
