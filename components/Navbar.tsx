"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/use-user";

const LINKS = [
  { href: "/", label: "Inicio", match: (p: string) => p === "/" },
  {
    href: "/games",
    label: "Biblioteca",
    match: (p: string) => p.startsWith("/games") || p.startsWith("/juegos"),
  },
  {
    href: "/salon-de-la-fama",
    label: "Salón de la Fama",
    match: (p: string) => p.startsWith("/salon-de-la-fama"),
  },
  { href: "/about", label: "Acerca de", match: (p: string) => p === "/about" },
] as const;

type LinkProps = { onNavigate: () => void };

function NavLinks({ onNavigate }: LinkProps) {
  const pathname = usePathname();
  return LINKS.map((l) => {
    const active = l.match(pathname);
    return (
      <Link
        key={l.href}
        href={l.href}
        className={`nav-link${active ? " on" : ""}`}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
      >
        {l.label}
      </Link>
    );
  });
}

function StaticNavLinks({ onNavigate }: LinkProps) {
  return LINKS.map((l) => (
    <Link key={l.href} href={l.href} className="nav-link" onClick={onNavigate}>
      {l.label}
    </Link>
  ));
}

function AuthButton({ onNavigate }: LinkProps) {
  const user = useUser();
  const router = useRouter();

  if (!user) {
    return (
      <Link className="btn" href="/auth" onClick={onNavigate}>
        Iniciar Sesión
      </Link>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-m"
      title="Cerrar sesión"
      onClick={async () => {
        onNavigate();
        // Solo este dispositivo; la sesión local se borra aunque falle la red.
        await createClient()?.auth.signOut({ scope: "local" });
        router.push("/");
      }}
    >
      👤 {user.name}
    </button>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <nav className="nav">
      <Link href="/" className="logo" onClick={close}>
        ARCADE VAULT
      </Link>
      <button
        type="button"
        className="btn burger"
        aria-label="Menú"
        aria-expanded={open}
        aria-controls="nav-links"
        onClick={() => setOpen((o) => !o)}
      >
        ☰
      </button>
      <div id="nav-links" className={`nav-links${open ? " open" : ""}`}>
        <Suspense fallback={<StaticNavLinks onNavigate={close} />}>
          <NavLinks onNavigate={close} />
        </Suspense>
        <AuthButton onNavigate={close} />
      </div>
    </nav>
  );
}
