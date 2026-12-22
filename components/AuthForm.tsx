"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { setUser } from "@/lib/storage";

export default function AuthForm() {
  const router = useRouter();
  const [register, setRegister] = useState(false);

  const signIn = (name: string) => {
    setUser({ name: name.toUpperCase().slice(0, 12) });
    router.push("/games");
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // TODO BACKEND: login/registro real.
    const name = new FormData(e.currentTarget).get("username");
    signIn(String(name ?? "").trim());
  };

  return (
    <div className="pnl auth">
      <span className="logo">ARCADE VAULT</span>
      <div className="tabs" style={{ justifyContent: "center" }}>
        <button
          type="button"
          className={`btn${!register ? " on" : ""}`}
          aria-pressed={!register}
          onClick={() => setRegister(false)}
        >
          INICIAR SESIÓN
        </button>
        <button
          type="button"
          className={`btn${register ? " on" : ""}`}
          aria-pressed={register}
          onClick={() => setRegister(true)}
        >
          CREAR CUENTA
        </button>
      </div>
      <form onSubmit={onSubmit}>
        <label>
          Usuario
          <input
            name="username"
            required
            maxLength={12}
            autoComplete="username"
          />
        </label>
        {register && (
          <label>
            Correo electrónico
            <input name="email" type="email" required autoComplete="email" />
          </label>
        )}
        <label>
          Contraseña
          <input
            name="password"
            type="password"
            required
            minLength={4}
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        <button className="btn btn-y" type="submit">
          {register ? "CREAR CUENTA" : "ENTRAR"}
        </button>
      </form>
      <div className="auth-or">— o continúa con —</div>
      <div className="auth-social">
        <button
          type="button"
          className="btn"
          onClick={() => signIn("GOOGLE_USER")}
        >
          Google
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => signIn("GITHUB_USER")}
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
