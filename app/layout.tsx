import type { Metadata, Viewport } from "next";
import { Courier_Prime, Press_Start_2P } from "next/font/google";
import Navbar from "@/components/Navbar";
import "./globals.css";

const pressStart = Press_Start_2P({
  variable: "--font-press-start",
  weight: "400",
  subsets: ["latin"],
});

const courierPrime = Courier_Prime({
  variable: "--font-courier-prime",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ARCADE VAULT",
  description:
    "Portal de videojuegos retro: biblioteca de juegos, tabla de puntuaciones y reproductor tipo monitor CRT.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#0a0a0f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${pressStart.variable} ${courierPrime.variable} antialiased`}
      suppressHydrationWarning
    >
      <body>
        <div className="retro-grid" aria-hidden="true">
          <i />
        </div>
        <div className="scanlines" aria-hidden="true" />
        <Navbar />
        {children}
      </body>
    </html>
  );
}
