"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { sendContact } from "@/app/about/actions";
import {
  CONTACT_LIMITS,
  CONTACT_SEND_ERROR,
  validateContact,
  type ContactInput,
} from "@/lib/contact";

const EMPTY: ContactInput = { name: "", email: "", msg: "", website: "" };
const SHAKE_MS = 400;

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [sentName, setSentName] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [isPending, startTransition] = useTransition();
  const shakeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(shakeTimer.current), []);

  const update = (patch: Partial<ContactInput>) =>
    setForm((f) => ({ ...f, ...patch }));

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isPending) return;

    const invalid = validateContact(form);
    setError(invalid);
    if (invalid) {
      setShake(true);
      clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(false), SHAKE_MS);
      return;
    }

    startTransition(async () => {
      // La llamada misma puede fallar (sin red, deploy en curso): mismo error que un fallo de envío.
      const result = await sendContact(form).catch(() => ({
        ok: false as const,
        error: CONTACT_SEND_ERROR,
      }));
      if (result.ok) setSentName(form.name.trim());
      else setError(result.error);
    });
  };

  const reset = () => {
    setForm(EMPTY);
    setError(null);
    setSentName(null);
  };

  if (sentName !== null) {
    return (
      <div className="contact-form">
        <div className="terminal-success" role="status">
          <div className="term-bar" aria-hidden="true">
            <span className="dot r" />
            <span className="dot y" />
            <span className="dot g" />
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message
              --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              {`> MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, ${sentName.toUpperCase()}.`}
              <span className="caret" aria-hidden="true">
                _
              </span>
            </div>
            <button className="btn btn-ghost" type="button" onClick={reset}>
              ENVIAR OTRO MENSAJE
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      className={`contact-form${shake ? " shake" : ""}`}
      onSubmit={onSubmit}
      noValidate
    >
      <div className="field">
        <label htmlFor="contact-name">NOMBRE</label>
        <input
          id="contact-name"
          name="name"
          autoComplete="name"
          maxLength={CONTACT_LIMITS.name}
          placeholder="px_kai"
          value={form.name}
          onChange={(e) => update({ name: e.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={CONTACT_LIMITS.email}
          placeholder="jugador@vault.gg"
          value={form.email}
          onChange={(e) => update({ email: e.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="contact-msg">MENSAJE</label>
        <textarea
          id="contact-msg"
          name="msg"
          rows={5}
          maxLength={CONTACT_LIMITS.msg}
          placeholder="Cuéntanos qué tienes en mente…"
          value={form.msg}
          onChange={(e) => update({ msg: e.target.value })}
        />
      </div>
      <div className="contact-hp" aria-hidden="true">
        <label htmlFor="contact-website">Sitio web</label>
        <input
          id="contact-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(e) => update({ website: e.target.value })}
        />
      </div>
      {error && (
        <p className="contact-error" role="alert">
          {error}
        </p>
      )}
      <button className="btn btn-xl press" type="submit" disabled={isPending}>
        {isPending ? "ENVIANDO…" : "▶ ENVIAR MENSAJE"}
      </button>
    </form>
  );
}
