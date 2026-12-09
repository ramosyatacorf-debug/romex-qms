"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Home } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";

export default function MicroShell({
  children,
  title,
  code,
}: {
  children: ReactNode;
  title?: string;
  code?: string;
}) {
  return (
    <DashboardShell>
      <div className="min-h-screen flex flex-col bg-[var(--md-surface)]">
        <header
          className="h-[64px] bg-[var(--md-surface-container-low)] border-b px-4 sm:px-6 flex items-center justify-between gap-3"
          style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}
        >
          <div className="min-w-0">
            <h1 className="text-[19px] sm:text-[21px] font-semibold text-[var(--md-on-surface)] truncate">
              {title || "Microbiología"}
            </h1>
            <p className="text-[11px] text-[var(--md-primary)] font-medium truncate">
              {code || "Exportadora RomEx S.A."}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[12.5px] font-medium text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]"
          >
            <Home size={15} />
            <span className="hidden sm:inline">Portal</span>
          </Link>
        </header>
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-7">
          {children}
        </main>
        <footer
          className="px-4 sm:px-6 py-3 text-[11px] text-[var(--md-on-surface-variant)] border-t flex items-center justify-between"
          style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}
        >
          <span>Sistema de Microbiología · RomEx QMS</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            En línea
          </span>
        </footer>
      </div>
    </DashboardShell>
  );
}
