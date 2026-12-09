"use client";

import { useState, useCallback } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  FlaskConical,
  Beaker,
  Droplets,
  Disc3,
  Leaf,
  ClipboardCheck,
  LineChart,
  Percent,
  Gauge,
  Download,
  Loader2,
} from "lucide-react";
import { FQ_MODULES } from "@/lib/fq-modules";
import DashboardShell from "@/components/DashboardShell";
import { importAllFqData, type ImportResult } from "@/lib/fq-import";

const ICONS: Record<string, ReactNode> = {
  "torta-trozada": <Beaker size={18} strokeWidth={1.7} />,
  "torta-alcalina": <FlaskConical size={18} strokeWidth={1.7} />,
  cocoa: <Leaf size={18} strokeWidth={1.7} />,
  "nibs-cascara": <Leaf size={18} strokeWidth={1.7} />,
  manteca: <Droplets size={18} strokeWidth={1.7} />,
  licor: <Beaker size={18} strokeWidth={1.7} />,
  prensa: <Disc3 size={18} strokeWidth={1.7} />,
  "registro-prensas": <Gauge size={18} strokeWidth={1.7} />,
  "validacion-licor": <ClipboardCheck size={18} strokeWidth={1.7} />,
  "grasa-nirs": <LineChart size={18} strokeWidth={1.7} />,
  "grasa-pt": <Percent size={18} strokeWidth={1.7} />,
};

const TONES: Record<string, string> = {
  "torta-trozada": "bg-blue-100 text-blue-900",
  "torta-alcalina": "bg-indigo-100 text-indigo-900",
  cocoa: "bg-amber-100 text-amber-900",
  "nibs-cascara": "bg-orange-100 text-orange-900",
  manteca: "bg-yellow-100 text-yellow-900",
  licor: "bg-rose-100 text-rose-900",
  prensa: "bg-sky-100 text-sky-900",
  "registro-prensas": "bg-blue-100 text-blue-900",
  "validacion-licor": "bg-emerald-100 text-emerald-900",
  "grasa-nirs": "bg-cyan-100 text-cyan-900",
  "grasa-pt": "bg-teal-100 text-teal-900",
};

export default function FisicoQuimicoHubPage() {
  const [toast, setToast] = useState("");
  const [importing, setImporting] = useState(false);
  const [importLog, setImportLog] = useState<ImportResult[] | null>(null);

  const handleImport = useCallback(
    async (mode: "replace" | "skip-if-has-data") => {
      if (importing) return;
      if (mode === "replace") {
        const ok = confirm(
          "Esto cargará los datos del Excel 2026 en todos los módulos.\n\nSi ya hay registros, se reemplazarán. ¿Continuar?"
        );
        if (!ok) return;
      }
      setImporting(true);
      setImportLog(null);
      try {
        const results = await importAllFqData(mode);
        setImportLog(results);
        const total = results.reduce((s, r) => s + (r.ok ? r.count : 0), 0);
        const fails = results.filter((r) => !r.ok);
        if (fails.length === 0) {
          setToast(`Datos cargados: ${total.toLocaleString()} registros en ${results.length} módulos.`);
        } else {
          setToast(`Carga parcial: ${total.toLocaleString()} ok, ${fails.length} con error.`);
        }
        setTimeout(() => setToast(""), 4500);
      } catch {
        setToast("No se pudo importar. Revisa la conexión.");
        setTimeout(() => setToast(""), 3500);
      } finally {
        setImporting(false);
      }
    },
    [importing]
  );

  return (
    <DashboardShell>
      <div className="min-h-screen flex flex-col" style={{ background: "var(--md-surface)" }}>
        <main className="flex-1 px-5 sm:px-8 py-7 sm:py-8">
          <div className="max-w-7xl">
            <header className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div className="max-w-xl">
                <h1
                  className="text-[24px] sm:text-[28px] font-normal tracking-tight mb-1.5 leading-tight"
                  style={{ color: "var(--md-on-surface)" }}
                >
                  Físico Químico
                </h1>
                <p className="text-[14px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                  Cada hoja del registro RRF es un submódulo. Carga el Excel 2026 y selecciona el que deseas gestionar.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => handleImport("skip-if-has-data")}
                  className="md-btn-outlined !h-10 !px-4 text-[13px]"
                >
                  {importing ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  Completar vacíos
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => handleImport("replace")}
                  className="md-btn-filled !h-10 !px-4 text-[13px]"
                >
                  {importing ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  Cargar Excel 2026
                </button>
              </div>
            </header>

            {importLog && (
              <div
                className="mb-6 p-4 rounded-2xl border text-[12.5px]"
                style={{
                  background: "var(--md-surface-container-lowest)",
                  borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                }}
              >
                <p className="font-medium mb-2" style={{ color: "var(--md-on-surface)" }}>
                  Resultado de la importación
                </p>
                <ul className="space-y-1 max-h-40 overflow-y-auto">
                  {importLog.map((r) => (
                    <li
                      key={r.key}
                      style={{ color: r.ok ? "var(--md-on-surface-variant)" : "var(--md-error)" }}
                    >
                      {r.ok ? "✓" : "✗"} {r.title}: {r.count.toLocaleString()}
                      {r.error ? ` — ${r.error}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 mb-4">
              <h2
                className="text-[12px] font-medium uppercase tracking-[0.08em]"
                style={{ color: "var(--md-on-surface-variant)" }}
              >
                Submódulos
              </h2>
              <span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                {FQ_MODULES.length} activos
              </span>
            </div>

            <div
              id="modulos-fq"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
              {FQ_MODULES.map((m, i) => {
                const tone = TONES[m.slug] || "bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]";
                const href = `/dashboard/fisico-quimico/${m.slug}`;
                return (
                  <Link key={m.slug} href={href} className="block">
                    <div
                      className="group relative flex flex-col min-h-[148px] p-5 transition-all duration-200 cursor-pointer hover:shadow-[var(--md-elevation-2)]"
                      style={{
                        background: "var(--md-surface-container-lowest)",
                        borderRadius: "var(--md-radius-lg)",
                        border: "1px solid color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                        boxShadow: "var(--md-elevation-1)",
                      }}
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <p
                          className="text-[11px] font-medium tracking-[0.08em] uppercase pt-1"
                          style={{ color: "var(--md-on-surface-variant)" }}
                        >
                          Submódulo {String(i + 1).padStart(2, "0")}
                        </p>
                        <div
                          className={`w-10 h-10 flex items-center justify-center shrink-0 ${tone}`}
                          style={{ borderRadius: "var(--md-radius-md)" }}
                        >
                          {ICONS[m.slug] || <FlaskConical size={18} />}
                        </div>
                      </div>

                      <h3
                        className="text-[15px] font-medium leading-snug mb-1 tracking-tight"
                        style={{ color: "var(--md-on-surface)" }}
                      >
                        {m.title}
                      </h3>

                      <p
                        className="text-[13px] leading-relaxed line-clamp-2 flex-1"
                        style={{ color: "var(--md-on-surface-variant)" }}
                      >
                        {m.description}
                      </p>

                      <p
                        className="text-[11px] mt-2 font-medium"
                        style={{ color: "var(--md-on-surface-variant)" }}
                      >
                        {m.codigo} · {m.short}
                      </p>

                      <div
                        className="mt-3 pt-3 flex items-center justify-between"
                        style={{
                          borderTop:
                            "1px solid color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
                        }}
                      >
                        <span
                          className="text-[13px] font-medium"
                          style={{ color: "var(--md-on-surface-variant)" }}
                        >
                          Abrir
                        </span>
                        <ArrowUpRight size={16} style={{ color: "var(--md-outline)" }} />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </main>

        <footer
          className="px-5 sm:px-8 py-3.5 flex items-center justify-between text-[11px] border-t"
          style={{
            color: "var(--md-on-surface-variant)",
            borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
            background: "color-mix(in srgb, var(--md-surface-container-lowest) 80%, transparent)",
          }}
        >
          <span>Físico Químico · RomEx QMS</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {FQ_MODULES.length} submódulos
          </span>
        </footer>

        {toast && (
          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium shadow-lg max-w-[90vw] text-center"
            style={{ background: "var(--md-on-surface)", color: "var(--md-surface)" }}
            role="status"
          >
            {toast}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
