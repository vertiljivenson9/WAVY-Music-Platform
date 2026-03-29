import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WAVY — Descarga Música Sin Anuncios",
  description: "Reproduce y descarga música sin anuncios. Limpio, rápido, sin basura.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-[#0a0a0a] antialiased">{children}</body>
    </html>
  );
}
