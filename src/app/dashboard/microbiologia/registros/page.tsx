"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { ArrowLeft, Microscope } from "lucide-react";
import { MICRO_MODULES } from "@/lib/micro-modules";

export default function MicroRegistrosHubPage() {
  const router = useRouter();
  const first = MICRO_MODULES.find((m) => m.ready);

  useEffect(() => {
    if (first) {
      router.replace("/dashboard/microbiologia/registros/" + first.slug);
    }
  }, [first, router]);

  return (
    <DashboardShell>
      <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
        <header
          className="sticky top-0 z-10 h-[64px] flex items-center gap-3 px-4 sm:px-6 border-b"
          style={{
            background: "var(--md-surface-container-low)",
            borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
          }}
        >
          <Link
            href="/dashboard/microbiologia"
            className="p-2 rounded-full hover:bg-[var(--md-surface-container)]"
            aria-label="Volver"
          >
            <ArrowLeft size={18} />
          </Link>
          <Microscope size={18} className="text-[var(--md-primary)] shrink-0" />
          <div className="min-w-0">
            <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>
              Registros microbiologicos
            </h1>
            <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
              Elija un producto en el menu lateral
            </p>
          </div>
        </header>
        <main className="max-w-lg mx-auto px-6 py-16 text-center">
          <Microscope size={36} className="mx-auto mb-4 text-[var(--md-primary)] opacity-80" />
          <p className="text-[15px] font-medium mb-2" style={{ color: "var(--md-on-surface)" }}>
            Productos en el sidebar
          </p>
          <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
            Use Area de analisis a la izquierda para abrir Torta estandar, Cocoa, Prensa y el resto.
          </p>
          {first && (
            <Link
              href={"/dashboard/microbiologia/registros/" + first.slug}
              className="inline-flex mt-6 h-10 px-5 rounded-full text-[13.5px] font-medium items-center"
              style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}
            >
              Ir a {first.title}
            </Link>
          )}
        </main>
      </div>
    </DashboardShell>
  );
}
