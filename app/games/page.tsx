import GameLibrary from "@/components/GameLibrary";

export default function GamesPage() {
  return (
    <main className="page">
      <section className="hero">
        <h1>ARCADE VAULT</h1>
        <p>INSERTA UNA MONEDA PARA JUGAR</p>
      </section>
      <GameLibrary />
    </main>
  );
}
