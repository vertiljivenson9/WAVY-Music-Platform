import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WAVY — Descarga Música Sin Anuncios",
  description: "Plataforma limpia para reproducir y descargar música. Sin anuncios, sin basura.",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎵</text></svg>",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="bg-[#0a0a0a] antialiased">{children}</body>
    </html>
  );
}
