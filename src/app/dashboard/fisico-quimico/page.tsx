"use client";

import { useEffect, useState, useCallback } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  Home,
  LayoutGrid,
  Settings,
  BarChart3,
  Info,
  LogOut,
  ArrowRight,
  FlaskConical,
  ChevronDown,
  CalendarDays,
  Clock,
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
import { importAllFqData, type ImportResult } from "@/lib/fq-import";

const ICONS: Record<string, ReactNode> = {
  "torta-trozada": <Beaker size={26} strokeWidth={1.6} />,
  "torta-alcalina": <FlaskConical size={26} strokeWidth={1.6} />,
  cocoa: <Leaf size={26} strokeWidth={1.6} />,
  manteca: <Droplets size={26} strokeWidth={1.6} />,
  licor: <Beaker size={26} strokeWidth={1.6} />,
  prensa: <Disc3 size={26} strokeWidth={1.6} />,
  "registro-prensas": <Gauge size={26} strokeWidth={1.6} />,
  "validacion-licor": <ClipboardCheck size={26} strokeWidth={1.6} />,
  "grasa-nirs": <LineChart size={26} strokeWidth={1.6} />,
  "grasa-pt": <Percent size={26} strokeWidth={1.6} />,
};

const COLORS: Record<string, { bg: string; color: string; arrow: string }> = {
  "torta-trozada": { bg: "bg-violet-100", color: "text-violet-600", arrow: "bg-violet-500" },
  "torta-alcalina": { bg: "bg-indigo-100", color: "text-indigo-600", arrow: "bg-indigo-500" },
  cocoa: { bg: "bg-amber-100", color: "text-amber-700", arrow: "bg-amber-500" },
  manteca: { bg: "bg-yellow-100", color: "text-yellow-700", arrow: "bg-yellow-500" },
  licor: { bg: "bg-rose-100", color: "text-rose-600", arrow: "bg-rose-500" },
  prensa: { bg: "bg-sky-100", color: "text-sky-600", arrow: "bg-sky-500" },
  "registro-prensas": { bg: "bg-blue-100", color: "text-blue-700", arrow: "bg-blue-600" },
  "validacion-licor": { bg: "bg-emerald-100", color: "text-emerald-600", arrow: "bg-emerald-500" },
  "grasa-nirs": { bg: "bg-cyan-100", color: "text-cyan-700", arrow: "bg-cyan-500" },
  "grasa-pt": { bg: "bg-teal-100", color: "text-teal-700", arrow: "bg-teal-500" },
};

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    // 30s basta para fecha/hora; evita re-render cada segundo del hub completo
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function FisicoQuimicoHubPage() {
  const now = useClock();
  const [toast, setToast] = useState("");
  const [importing, setImporting] = useState(false);
  const [importLog, setImportLog] = useState<ImportResult[] | null>(null);
  const fecha = now.toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" });
  const hora = now.toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const showSoon = (label: string) => {
    setToast(`${label} estará disponible próximamente.`);
    setTimeout(() => setToast(""), 2800);
  };

  const scrollToModules = () => {
    document.getElementById("modulos-fq")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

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
    <div className="min-h-screen flex bg-[#eef3fb]">
      <aside className="hidden md:flex w-[232px] shrink-0 flex-col bg-white border-r border-slate-200/80">
        <div className="px-5 pt-6 pb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-400 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-500/25">
              <FlaskConical size={22} strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-[16px] font-bold text-slate-800 tracking-tight leading-none">RomEx</p>
              <p className="text-[10px] text-slate-400 mt-1 leading-tight">Físico Químico</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 space-y-0.5">
          <SideItem href="/dashboard/fisico-quimico" icon={<Home size={17} />} label="Inicio" active />
          <SideItem onSoon={scrollToModules} icon={<LayoutGrid size={17} />} label="Módulos" />
          <SideItem onSoon={() => showSoon("Configuración")} icon={<Settings size={17} />} label="Configuración" />
          <SideItem onSoon={() => showSoon("Reportes")} icon={<BarChart3 size={17} />} label="Reportes" />
          <SideItem onSoon={() => showSoon("Acerca de")} icon={<Info size={17} />} label="Acerca de" />
          <div className="pt-2">
            <SideItem href="/dashboard" icon={<LogOut size={17} />} label="Salir" />
          </div>
        </nav>

        <div className="px-4 py-4 border-t border-slate-100">
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-slate-50 cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-[12px] font-semibold">R</div>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-slate-700 truncate">Usuario</p>
              <p className="text-[11px] text-slate-400">Laboratorio</p>
            </div>
            <ChevronDown size={14} className="text-slate-400" />
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[64px] bg-white/80 backdrop-blur border-b border-slate-200/70 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] text-slate-400 font-medium">Exportadora RomEx S.A.</p>
            <h1 className="text-[22px] sm:text-[24px] font-bold text-[#1e3a8a] tracking-tight leading-none">Físico Químico</h1>
          </div>
          <div className="hidden lg:flex items-center gap-5 text-[12.5px] text-slate-500">
            <span className="text-slate-400">Análisis y control por producto</span>
            <span className="h-4 w-px bg-slate-200" />
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={14} className="text-slate-400" />
              {fecha}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock size={14} className="text-slate-400" />
              {hora}
            </span>
          </div>
        </header>

        <main className="flex-1 px-5 sm:px-8 py-7 sm:py-8 relative overflow-hidden">
          <div className="pointer-events-none absolute right-0 top-0 w-[420px] h-[420px] opacity-[0.12]">
            <div className="absolute right-10 top-8 w-40 h-40 rounded-full border-2 border-violet-400" />
            <div className="absolute right-28 top-24 w-24 h-24 rounded-full border border-violet-300" />
          </div>

          <div className="relative max-w-5xl">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
              <div>
                <h2 className="text-[22px] sm:text-[26px] font-bold text-[#1e3a8a] tracking-tight mb-1.5">
                  Sistema de Análisis Físico Químico
                </h2>
                <p className="text-[14px] text-slate-500 max-w-xl">
                  Cada hoja del registro RRF es un módulo independiente. Carga los datos del Excel 2026 y selecciona el módulo a gestionar.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => handleImport("skip-if-has-data")}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-violet-200 bg-white text-violet-700 text-[13px] font-medium hover:bg-violet-50 disabled:opacity-60"
                >
                  {importing ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  Completar vacíos
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => handleImport("replace")}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-[13px] font-medium disabled:opacity-60"
                >
                  {importing ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  Cargar Excel 2026
                </button>
              </div>
            </div>

            {importLog && (
              <div className="mb-6 p-4 rounded-2xl border border-slate-200 bg-white text-[12.5px]">
                <p className="font-semibold text-slate-800 mb-2">Resultado de la importación</p>
                <ul className="space-y-1 max-h-40 overflow-y-auto">
                  {importLog.map((r) => (
                    <li key={r.key} className={r.ok ? "text-slate-600" : "text-red-600"}>
                      {r.ok ? "✓" : "✗"} {r.title}: {r.count.toLocaleString()}
                      {r.error ? ` — ${r.error}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div id="modulos-fq" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {FQ_MODULES.map((m, i) => {
                const c = COLORS[m.slug] || COLORS["torta-trozada"];
                const href = `/dashboard/fisico-quimico/${m.slug}`;
                return (
                  <Link key={m.slug} href={href} className="block">
                    <div className="group relative bg-white rounded-2xl border border-slate-100 p-5 min-h-[118px] transition-all duration-200 hover:shadow-[0_8px_30px_rgba(30,58,138,0.08)] hover:border-slate-200 cursor-pointer">
                      <div className="flex items-start gap-4">
                        <div className={`w-14 h-14 rounded-2xl ${c.bg} ${c.color} flex items-center justify-center shrink-0`}>
                          {ICONS[m.slug] || <FlaskConical size={26} />}
                        </div>
                        <div className="min-w-0 flex-1 pt-0.5">
                          <h3 className="text-[15px] font-semibold text-slate-800 tracking-tight leading-snug">
                            {i + 1}. {m.title}
                          </h3>
                          <p className="text-[12.5px] text-slate-500 mt-1 leading-relaxed">{m.description}</p>
                          <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                            {m.codigo} · {m.short}
                          </p>
                        </div>
                        <div className={`w-8 h-8 rounded-full ${c.arrow} text-white flex items-center justify-center shrink-0 mt-1 opacity-90 group-hover:opacity-100`}>
                          <ArrowRight size={15} strokeWidth={2.2} />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </main>

        <footer className="px-5 sm:px-8 py-3 flex items-center justify-between text-[11.5px] text-slate-400 border-t border-slate-200/60 bg-white/50">
          <span>Sistema de Físico Químico · RomEx QMS</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {FQ_MODULES.length} módulos
          </span>
        </footer>
      </div>

      {toast && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium shadow-lg bg-slate-800 text-white max-w-[90vw] text-center"
          role="status"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function SideItem({
  href,
  icon,
  label,
  active,
  onSoon,
}: {
  href?: string;
  icon: ReactNode;
  label: string;
  active?: boolean;
  onSoon?: () => void;
}) {
  const className = `flex items-center gap-2.5 h-10 px-3 rounded-xl text-[13px] font-medium transition-colors w-full text-left ${
    active ? "bg-violet-50 text-violet-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
  }`;
  const inner = (
    <>
      <span className={active ? "text-violet-600" : "text-slate-400"}>{icon}</span>
      <span className="flex-1">{label}</span>
    </>
  );
  if (onSoon) {
    return (
      <button type="button" onClick={onSoon} className={className}>
        {inner}
      </button>
    );
  }
  return (
    <Link href={href || "#"} className={className}>
      {inner}
    </Link>
  );
}
