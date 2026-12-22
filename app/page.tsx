import Link from "next/link";
import FeatureIcon, { type FeatureKind } from "@/components/home/FeatureIcon";
import FloatingSilhouettes from "@/components/home/FloatingSilhouettes";
import GamesRail from "@/components/home/GamesRail";
import HomeStats from "@/components/home/HomeStats";
import RecentScores from "@/components/home/RecentScores";
import Reveal from "@/components/home/Reveal";
import TopPlayers from "@/components/home/TopPlayers";

const FEATURES: { i: FeatureKind; t: string; d: string; c: string }[] = [
  {
    i: "GAMEPAD",
    t: "JUEGOS CLÁSICOS",
    d: "Arkanoid, Tetris, Snake y muchos más. Los mejores arcades de todos los tiempos en un solo lugar.",
    c: "cyan",
  },
  {
    i: "FREE",
    t: "100% GRATIS",
    d: "Sin suscripciones, sin pagos ocultos. Todos los juegos disponibles de forma gratuita.",
    c: "yellow",
  },
  {
    i: "TROPHY",
    t: "LADDER BOARDS",
    d: "Compite con jugadores de todo el mundo. Escala el ranking y demuestra quién es el mejor.",
    c: "magenta",
  },
  {
    i: "ROCKET",
    t: "SIEMPRE CRECIENDO",
    d: "Agregamos nuevos juegos constantemente. Vuelve seguido, siempre habrá algo nuevo que jugar.",
    c: "green",
  },
];

const PLAN = [
  "✔ Acceso a todos los juegos",
  "✔ Ranking global y salón de la fama",
  "✔ Sin anuncios entre partidas",
  "✔ Guarda tus puntuaciones",
  "✔ Nuevos juegos cada mes",
  "✔ Funciona en cualquier navegador",
];

const FAQ = [
  {
    q: "¿REALMENTE ES GRATIS?",
    a: 'Sí. Arcade Vault es un proyecto sin fines de lucro hecho por amor a los clásicos. No hay versión "premium" escondida.',
  },
  {
    q: "¿NECESITO CREAR CUENTA?",
    a: "No. Puedes jugar como invitado. Si quieres guardar tu puntuación y aparecer en el ranking, regístrate en 10 segundos.",
  },
  {
    q: "¿CÓMO SOBREVIVEN SIN COBRAR?",
    a: "Es un proyecto comunitario. Si te gusta, compártelo. Esa es toda la moneda que aceptamos.",
  },
];

function SectionHead({
  n,
  color,
  title,
}: {
  n: string;
  color: string;
  title: string;
}) {
  return (
    <div className="section-head">
      <div className={`kicker pixel neon-${color}`}>{`// ${n}`}</div>
      <h2 className="section-title">{title}</h2>
      <div className="section-rule" />
    </div>
  );
}

export default function Home() {
  return (
    <main className="home">
      {/* HERO */}
      <section className="home-hero">
        <FloatingSilhouettes />
        <div className="home-hero-inner">
          <div className="hero-eyebrow pixel neon-yellow">
            ▸ INSERTA UNA MONEDA<span className="blink">_</span>
          </div>
          <h1 className="home-title">
            <span className="line-1">EL ARCADE</span>
            <span className="line-2">CLÁSICO ESTÁ</span>
            <span className="line-3">DE VUELTA</span>
          </h1>
          <p className="home-sub">
            Juega los mejores clásicos directamente en tu navegador.
            <br />
            Sin descargas. Sin costo. Solo diversión.
          </p>
          <div className="home-ctas">
            <Link className="btn btn-xl btn-pulse" href="/games">
              ▶ EXPLORAR JUEGOS
            </Link>
            <Link className="btn btn-xl btn-m" href="/auth">
              ✦ CREAR CUENTA
            </Link>
          </div>
          <div className="hero-scroll" aria-hidden="true">
            <span>DESLIZA</span>
            <span className="arrow">▼</span>
          </div>
        </div>
      </section>

      {/* WHY */}
      <Reveal className="home-section">
        <SectionHead n="01" color="magenta" title="¿POR QUÉ ARCADE VAULT?" />
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div key={f.i} className={`feature-card ${f.c}`}>
              <FeatureIcon kind={f.i} />
              <h3 className="ft-title pixel" style={{ margin: 0 }}>
                {f.t}
              </h3>
              <p className="ft-desc" style={{ margin: 0 }}>
                {f.d}
              </p>
            </div>
          ))}
        </div>
      </Reveal>

      {/* GAMES PREVIEW */}
      <Reveal className="home-section">
        <SectionHead n="02" color="cyan" title="JUEGOS DISPONIBLES AHORA" />
        <GamesRail />
        <div className="rail-more">
          <Link className="btn btn-lg" href="/games">
            VER TODOS LOS JUEGOS →
          </Link>
        </div>
      </Reveal>

      {/* STATS */}
      <Reveal className="home-stats">
        <HomeStats />
      </Reveal>

      {/* ACTIVITY */}
      <Reveal className="home-section">
        <SectionHead n="03" color="yellow" title="ACTIVIDAD EN VIVO" />
        <div className="activity-grid">
          <div className="activity-card">
            <div className="ac-head">
              <h3 className="ac-title pixel" style={{ margin: 0 }}>
                ▸ ÚLTIMAS PUNTUACIONES
              </h3>
            </div>
            <RecentScores />
          </div>
          <div className="activity-card">
            <div className="ac-head">
              <h3 className="ac-title pixel neon-magenta" style={{ margin: 0 }}>
                ▸ TOP JUGADORES
              </h3>
              <Link className="lb-link" href="/salon-de-la-fama">
                VER SALÓN →
              </Link>
            </div>
            <TopPlayers />
          </div>
        </div>
      </Reveal>

      {/* PRICING */}
      <Reveal className="home-section">
        <SectionHead n="04" color="green" title="PRECIOS" />
        <div className="pricing-grid">
          <div className="price-card">
            <div className="pc-label pixel">PLAN ÚNICO</div>
            <h3 className="pc-name pixel">JUGADOR VAULT</h3>
            <div className="pc-amount">
              <span className="pc-amount-n">$0</span>
              <span className="pc-amount-u">/ SIEMPRE</span>
            </div>
            <div className="pc-tag">SIN TRUCOS · SIN LETRA PEQUEÑA</div>
            <ul className="pc-list">
              {PLAN.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Link className="btn btn-xl btn-pulse" href="/auth">
              EMPEZAR GRATIS →
            </Link>
            <div className="pc-foot">No pedimos tarjeta. Nunca lo haremos.</div>
            <div className="pc-stamp pixel" aria-hidden="true">
              FREE
              <br />
              PLAY
            </div>
          </div>

          <div className="pricing-faq">
            {FAQ.map((f) => (
              <div key={f.q} className="faq-item">
                <h3 className="faq-q pixel">{f.q}</h3>
                <p className="faq-a">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* FINAL CTA */}
      <Reveal className="home-final">
        <h2 className="final-title pixel">¿LISTO PARA JUGAR?</h2>
        <Link className="btn btn-pulse final-cta" href="/games">
          INSERTAR MONEDA →
        </Link>
        <div className="final-tag">
          Gratis. Sin registro obligatorio. Empieza en segundos.
        </div>
      </Reveal>
    </main>
  );
}
