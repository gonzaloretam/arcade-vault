import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = { title: "Iniciar sesión · ARCADE VAULT" };

export default function AuthPage() {
  return (
    <main className="page">
      <AuthForm />
    </main>
  );
}
