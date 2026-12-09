"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import {
  ArrowLeft,
  Microscope,
  FlaskConical,
  Beaker,
  Leaf,
  Gauge,
  Droplets,
  Bug,
  Thermometer,
  ArrowRight,
} from "lucide-react";
import { MICRO_MODULES } from "@/lib/micro-modules";
import { safeGetJSON } from "@/lib/safe-storage";
import type { MicroRow } from "@/lib/micro-types";

const ICONS: Record<string, ReactNode> = {
  "torta-estandar": <Beaker size={22} strokeWidth={1.6} />,
  "torta-alcalina": <FlaskConical size={22} strokeWidth={1.6} />,
  cocoa: <Leaf size={22} strokeWidth={1.6} />,
  "cocoa-gourmet": <Leaf size={22} strokeWidth={1.6} />,
  "torta-trozada-lima": <Beaker size={22} strokeWidth={1.6} />,
  prensa: <Gauge size={22} strokeWidth={1.6} />,
  licor: <Droplets size={22} strokeWidth={1.6} />,
  plaguicidas: <Bug size={22} strokeWidth={1.6} />,
  recuperaciones: <Microscope size={22} strokeWidth={1.6} />,
  "control-temperatura": <Thermometer size={22} strokeWidth={1.6} />,
};

export default function MicroRegistrosHubPage() {
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const next: Record<string, number> = {};
    for (const m of MICRO_MODULES) {
      const rows = safeGetJSON<MicroRow[]>(m.storageKey, []);
      next[m.slug] = Array.isArray(rows) ? rows.length : 0;
    }
    setCounts(next);
  }, []);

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
            Registros microbiológicos
          </h1>
          <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
            Por producto · lotes, parrillas y liberación
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <p className="text-[14px] mb-5 leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
          Cada producto del laboratorio es un módulo. En torta, cocoa y similares puedes registrar
          ensayos por lote, liberar y ver el gráfico RTAW / Mohos.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MICRO_MODULES.map((m) => {
            const n = counts[m.slug] ?? 0;
            const body = (
              <div
                className={`flex items-start gap-3 p-4 rounded-2xl border transition-all ${
                  m.ready ? "hover:shadow-[var(--md-elevation-2)] cursor-pointer" : "opacity-55"
                }`}
                style={{
                  background: "var(--md-surface-container-lowest)",
                  borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                  boxShadow: m.ready ? "var(--md-elevation-1)" : "none",
                }}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: "var(--md-primary-container)",
                    color: "var(--md-on-primary-container)",
                  }}
                >
                  {ICONS[m.slug] || <Microscope size={22} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-medium" style={{ color: "var(--md-on-surface)" }}>
                      {m.title}
                    </h2>
                    {m.ready && <ArrowRight size={16} style={{ color: "var(--md-outline)" }} />}
                  </div>
                  <p className="text-[12.5px] mt-0.5 leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                    {m.description}
                  </p>
                  <p className="text-[11.5px] mt-1.5 font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    {m.short}
                    {m.ready ? ` · ${n.toLocaleString()} ensayo${n === 1 ? "" : "s"}` : " · Próximamente"}
                  </p>
                </div>
              </div>
            );

            if (!m.ready) return <div key={m.slug}>{body}</div>;
            return (
              <Link key={m.slug} href={`/dashboard/microbiologia/registros/${m.slug}`} className="block">
                {body}
              </Link>
            );
          })}
        </div>
      </main>
    </div>
    </DashboardShell>
  );
}
