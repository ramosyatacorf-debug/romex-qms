import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "RomEx QMS | Quality Management System",
  description: "Sistema de Gestión de Calidad del laboratorio de Exportadora RomEx S.A. - Núcleo central del ecosistema RomEx",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50">{children}</body>
    </html>
  );
}
