"use client";

import type { AuthError, SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { AUTH_LIMITS, AUTH_SIGNUP_OK, authErrorMessage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

type Notice = { kind: "error" | "ok"; text: string };

const callbackUrl = () => `${window.location.origin}/auth/callback`;

function NoticeText({ kind, text }: Notice) {
  return (
    <p
      className={`auth-notice${kind === "ok" ? " ok" : ""}`}
      role={kind === "ok" ? "status" : "alert"}
    >
      {text}
    </p>
  );
}

/** Error con el que vuelven /auth/confirm y /auth/callback. */
function UrlError() {
  const code = useSearchParams().get("error");
  return code && <NoticeText kind="error" text={authErrorMessage(code)} />;
}

export default function AuthForm() {
  const router = useRouter();
  const [register, setRegister] = useState(false);
  const [pending, setPending] = useState(false);
  // undefined: sin interacción todavía, se muestra el error de la URL.
  const [notice, setNotice] = useState<Notice | null>();

  // Al volver atrás desde el proveedor, el navegador puede restaurar la página "enviando".
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setPending(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  /** Ejecuta una acción de Auth; true si terminó sin error. */
  const run = async (
    action: (supabase: SupabaseClient) => Promise<{ error: AuthError | null }>,
  ): Promise<boolean> => {
    setPending(true);
    setNotice(null);
    let code: string | undefined;
    try {
      const supabase = createClient();
      if (supabase) {
        const { error } = await action(supabase);
        if (!error) return true;
        code = error.code;
      }
    } catch {
      // Sin red o respuesta inesperada: mensaje genérico.
    }
    setNotice({ kind: "error", text: authErrorMessage(code) });
    setPending(false);
    return false;
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    const ok = await run(({ auth }) =>
      register
        ? auth.signUp({
            email,
            password,
            options: {
              data: { username: String(data.get("username") ?? "").trim() },
              emailRedirectTo: callbackUrl(),
            },
          })
        : auth.signInWithPassword({ email, password }),
    );
    if (!ok) return;

    form.reset();
    setPending(false);
    if (register) setNotice({ kind: "ok", text: AUTH_SIGNUP_OK });
    else router.push("/games");
  };

  // Si sale bien, el navegador abandona la página: los botones siguen deshabilitados.
  const signInWith = (provider: "google" | "github") =>
    run(({ auth }) =>
      auth.signInWithOAuth({
        provider,
        options: { redirectTo: callbackUrl() },
      }),
    );

  const selectTab = (next: boolean) => {
    setRegister(next);
    setNotice(null);
  };

  return (
    <div className="pnl auth">
      <span className="logo">ARCADE VAULT</span>
      <div className="tabs" style={{ justifyContent: "center" }}>
        <button
          type="button"
          className={`btn${!register ? " on" : ""}`}
          aria-pressed={!register}
          disabled={pending}
          onClick={() => selectTab(false)}
        >
          INICIAR SESIÓN
        </button>
        <button
          type="button"
          className={`btn${register ? " on" : ""}`}
          aria-pressed={register}
          disabled={pending}
          onClick={() => selectTab(true)}
        >
          CREAR CUENTA
        </button>
      </div>
      <form onSubmit={onSubmit}>
        {register && (
          <label>
            Usuario
            <input
              name="username"
              required
              pattern=".*\S.*"
              title="Escribe un nombre de usuario"
              maxLength={AUTH_LIMITS.username}
              autoComplete="nickname"
            />
          </label>
        )}
        <label>
          Correo electrónico
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Contraseña
          <input
            name="password"
            type="password"
            required
            minLength={register ? AUTH_LIMITS.passwordMin : undefined}
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        {notice === undefined ? (
          <Suspense fallback={null}>
            <UrlError />
          </Suspense>
        ) : (
          notice && <NoticeText {...notice} />
        )}
        <button className="btn btn-y" type="submit" disabled={pending}>
          {pending ? "CONECTANDO…" : register ? "CREAR CUENTA" : "ENTRAR"}
        </button>
      </form>
      <div className="auth-or">— o continúa con —</div>
      <div className="auth-social">
        <button
          type="button"
          className="btn"
          disabled={pending}
          onClick={() => signInWith("google")}
        >
          Google
        </button>
        <button
          type="button"
          className="btn"
          disabled={pending}
          onClick={() => signInWith("github")}
        >
          GitHub
        </button>
      </div>
      <div className="btn-row" style={{ justifyContent: "center" }}>
        <Link className="btn btn-m" href="/games">
          JUGAR COMO INVITADO
        </Link>
      </div>
      <p style={{ fontSize: 12, color: "var(--dim)" }}>
        Los invitados guardan puntuaciones solo en este navegador.
      </p>
    </div>
  );
}
