import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <section className="hero not-found">
        <h1>404</h1>
        <h2>NIVEL NO ENCONTRADO</h2>
        <p>¿CONTINUAR?</p>
        <Link href="/games" className="btn btn-y">
          VOLVER AL VAULT
        </Link>
      </section>
    </main>
  );
}
