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
  CheckCircle2,
  Clock3,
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

  const readyModules = MICRO_MODULES.filter((m) => m.ready);
  const soonModules = MICRO_MODULES.filter((m) => !m.ready);
  const totalEnsayos = Object.values(counts).reduce((a, b) => a + b, 0);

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
          <div className="min-w-0 flex-1">
            <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>
              Registros microbiológicos
            </h1>
            <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
              Por producto · lotes, parrillas y liberación
            </p>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="mb-6 max-w-2xl">
            <p
              className="text-[11px] font-medium tracking-[0.08em] uppercase mb-2"
              style={{ color: "var(--md-on-surface-variant)" }}
            >
              Laboratorio · Microbiología
            </p>
            <p className="text-[14px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
              Cada producto es un módulo. En torta, cocoa y similares registras ensayos por lote
              (parrillas N-1…N-8), liberas y revisas el gráfico RTAW / Mohos. Un lote puede
              completarse en varios días.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {[
              { value: String(readyModules.length), label: "Módulos activos", hint: "listos para registrar" },
              { value: totalEnsayos.toLocaleString(), label: "Ensayos locales", hint: "en este dispositivo" },
              { value: String(soonModules.length), label: "Próximamente", hint: "licor, plaguicidas…" },
              { value: "Multi-día", label: "Por parrilla", hint: "fechas independientes", primary: true },
            ].map((card) => (
              <div
                key={card.label}
                className="p-4 rounded-2xl border"
                style={{
                  background: "var(--md-surface-container-lowest)",
                  borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                  boxShadow: "var(--md-elevation-1)",
                }}
              >
                <p
                  className="text-[22px] font-semibold tabular-nums leading-none"
                  style={{ color: card.primary ? "var(--md-primary)" : "var(--md-on-surface)" }}
                >
                  {card.value}
                </p>
                <p className="text-[12.5px] font-medium mt-1.5" style={{ color: "var(--md-on-surface)" }}>
                  {card.label}
                </p>
                <p className="text-[11px] mt-0.5" style={{ color: "var(--md-on-surface-variant)" }}>
                  {card.hint}
                </p>
              </div>
            ))}
          </div>

          <h2
            className="text-[12px] font-medium uppercase tracking-[0.08em] mb-3"
            style={{ color: "var(--md-on-surface-variant)" }}
          >
            Módulos activos
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
            {readyModules.map((m) => {
              const n = counts[m.slug] ?? 0;
              return (
                <Link key={m.slug} href={`/dashboard/microbiologia/registros/${m.slug}`} className="group block">
                  <div
                    className="flex items-start gap-3.5 p-4 rounded-2xl border transition-all hover:shadow-[var(--md-elevation-2)]"
                    style={{
                      background: "var(--md-surface-container-lowest)",
                      borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                      boxShadow: "var(--md-elevation-1)",
                    }}
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: "var(--md-primary-container)",
                        color: "var(--md-on-primary-container)",
                      }}
                    >
                      {ICONS[m.slug] || <Microscope size={22} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-medium" style={{ color: "var(--md-on-surface)" }}>
                          {m.title}
                        </h3>
                        <ArrowRight
                          size={16}
                          className="shrink-0 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                          style={{ color: "var(--md-primary)" }}
                        />
                      </div>
                      <p
                        className="text-[12.5px] mt-0.5 leading-relaxed line-clamp-2"
                        style={{ color: "var(--md-on-surface-variant)" }}
                      >
                        {m.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2.5">
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full"
                          style={{
                            background: "var(--md-secondary-container)",
                            color: "var(--md-on-secondary-container)",
                          }}
                        >
                          <CheckCircle2 size={11} />
                          Activo
                        </span>
                        <span className="text-[11.5px]" style={{ color: "var(--md-on-surface-variant)" }}>
                          {m.short}
                        </span>
                        <span
                          className="text-[11.5px] font-medium tabular-nums"
                          style={{ color: "var(--md-primary)" }}
                        >
                          {n.toLocaleString()} ensayo{n === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {soonModules.length > 0 && (
            <>
              <h2
                className="text-[12px] font-medium uppercase tracking-[0.08em] mb-3"
                style={{ color: "var(--md-on-surface-variant)" }}
              >
                Próximamente
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {soonModules.map((m) => (
                  <div
                    key={m.slug}
                    className="flex items-start gap-3.5 p-4 rounded-2xl border opacity-70"
                    style={{
                      background: "var(--md-surface-container-low)",
                      borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
                    }}
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: "var(--md-surface-container-high)",
                        color: "var(--md-on-surface-variant)",
                      }}
                    >
                      {ICONS[m.slug] || <Microscope size={22} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-medium" style={{ color: "var(--md-on-surface)" }}>
                        {m.title}
                      </h3>
                      <p
                        className="text-[12.5px] mt-0.5 leading-relaxed"
                        style={{ color: "var(--md-on-surface-variant)" }}
                      >
                        {m.description}
                      </p>
                      <span
                        className="inline-flex items-center gap-1 mt-2 text-[11px] font-medium px-2 py-0.5 rounded-full"
                        style={{
                          background: "var(--md-surface-container-highest)",
                          color: "var(--md-on-surface-variant)",
                        }}
                      >
                        <Clock3 size={11} />
                        Próximamente
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </DashboardShell>
  );
}
