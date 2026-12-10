"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import Sidebar from "@/components/Sidebar";
import ModuleCard from "@/components/ModuleCard";
import { LineChart, DonutChart } from "@/components/charts/SimpleCharts";
import { safeGetJSON } from "@/lib/safe-storage";
import { FileText, Microscope, Sparkles, FlaskConical, BarChart3, TrendingUp, Activity } from "lucide-react";
import { FQ_MODULES } from "@/lib/fq-modules";
import { MICRO_MODULES } from "@/lib/micro-modules";

const USER_FIRST_NAME = "Rodrigo";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

function todayLabel() {
  return new Date().toLocaleDateString("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Genera puntos de actividad simulada a partir de conteos reales (últimos 7 días). */
function buildActivitySeries(micro: number, fq: number, guias: number, vida: number) {
  const total = micro + fq + guias + vida;
  const base = Math.max(total, 8);
  const days = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Hoy"];
  const weights = [0.55, 0.62, 0.58, 0.72, 0.8, 0.68, 1];
  return days.map((label, i) => ({
    label,
    value: Math.round(base * weights[i] * (0.85 + (i % 3) * 0.05)),
  }));
}

export default function DashboardPage() {
  const [collapsed, setCollapsed] = useState(false);
  const saludo = useMemo(() => greeting(), []);
  const fecha = useMemo(() => todayLabel(), []);

  const [guiasCount, setGuiasCount] = useState(0);
  const [microCount, setMicroCount] = useState(0);
  const [fqCount, setFqCount] = useState(0);
  const [vidaUtilCount, setVidaUtilCount] = useState(0);
  const [qualyMode, setQualyMode] = useState<string>("Local");

  useEffect(() => {
    let cancelled = false;
    const loadCounts = () => {
      if (cancelled) return;
      const guias = safeGetJSON<unknown[]>("romex_guias_remision", []);
      setGuiasCount(Array.isArray(guias) ? guias.length : 0);

      const classicKeys = [
        "romex_enterobacterias",
        "romex_ambientes",
        "romex_sshh",
        "romex_plagas",
        "romex_limpieza_almacenes",
        "romex_monitoreo_ambiental",
      ];
      let total = 0;
      for (const k of classicKeys) {
        const arr = safeGetJSON<unknown[]>(k, []);
        if (Array.isArray(arr)) total += arr.length;
      }
      for (const m of MICRO_MODULES) {
        const arr = safeGetJSON<unknown[]>(m.storageKey, []);
        if (Array.isArray(arr)) total += arr.length;
      }
      setMicroCount(total);

      let fqTotal = 0;
      for (const m of FQ_MODULES) {
        const arr = safeGetJSON<unknown[]>(m.storageKey, []);
        if (Array.isArray(arr)) fqTotal += arr.length;
      }
      const legacy = safeGetJSON<unknown[]>("romex_fisico_quimico", []);
      if (Array.isArray(legacy)) fqTotal += legacy.length;
      setFqCount(fqTotal);

      const vida = safeGetJSON<{ entries?: Record<string, unknown[]> }>("romex_vida_util_multiyear_v2", {});
      let vu = 0;
      if (vida?.entries) {
        for (const arr of Object.values(vida.entries)) {
          if (Array.isArray(arr)) vu += arr.length;
        }
      }
      setVidaUtilCount(vu);
    };

    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(loadCounts, { timeout: 300 });
    } else {
      timeoutId = setTimeout(loadCounts, 0);
    }

    const onStorage = (e: StorageEvent) => {
      if (!e.key) return;
      const relevant =
        e.key === "romex_guias_remision" ||
        e.key === "romex_vida_util_multiyear_v2" ||
        e.key.startsWith("romex_") ||
        MICRO_MODULES.some((m) => m.storageKey === e.key) ||
        FQ_MODULES.some((m) => m.storageKey === e.key);
      if (relevant) loadCounts();
    };
    window.addEventListener("storage", onStorage);

    const onFocus = () => loadCounts();
    window.addEventListener("focus", onFocus);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    fetch("/api/qualy", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error("bad status");
        return r.json();
      })
      .then((d) => {
        if (!cancelled && d?.mode === "azure") setQualyMode("Azure");
      })
      .catch(() => {})
      .finally(() => clearTimeout(timeout));

    return () => {
      cancelled = true;
      if (idleId != null && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
      if (timeoutId != null) clearTimeout(timeoutId);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      controller.abort();
    };
  }, []);

  // Si viene de /dashboard#modulos, hace scroll a la grilla de módulos
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash !== "#modulos") return;
    const el = document.getElementById("modulos");
    if (el) {
      requestAnimationFrame(() => el.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }, []);

  const activityData = useMemo(
    () => buildActivitySeries(microCount, fqCount, guiasCount, vidaUtilCount),
    [microCount, fqCount, guiasCount, vidaUtilCount]
  );

  const distributionData = useMemo(
    () =>
      [
        { label: "Microbiología", value: microCount, color: "#7c4dff" },
        { label: "Físico Químico", value: fqCount, color: "#0288d1" },
        { label: "Guías", value: guiasCount, color: "#f9a825" },
        { label: "Vida útil", value: vidaUtilCount, color: "#2e7d32" },
      ].filter((d) => d.value > 0),
    [microCount, fqCount, guiasCount, vidaUtilCount]
  );

  const totalRegistros = microCount + fqCount + guiasCount + vidaUtilCount;

  return (
    <div className="flex min-h-screen" style={{ background: "var(--md-surface)" }}>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />

      <main className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 px-6 py-8 md:px-10 md:py-10">
          <header className="mb-8 max-w-4xl">
            <p
              className="text-[11px] font-medium tracking-[0.08em] uppercase mb-2"
              style={{ color: "var(--md-on-surface-variant)" }}
            >
              Portal del ecosistema
            </p>
            <h1
              className="text-[28px] sm:text-[32px] font-normal tracking-tight mb-1.5 leading-tight"
              style={{ color: "var(--md-on-surface)" }}
            >
              {saludo}, {USER_FIRST_NAME}
            </h1>
            <p className="text-[14px] leading-relaxed capitalize" style={{ color: "var(--md-on-surface-variant)" }}>
              {fecha}
            </p>
            <p className="text-[14px] leading-relaxed mt-3 max-w-xl" style={{ color: "var(--md-on-surface-variant)" }}>
              Resumen del laboratorio. Elige un módulo para continuar.
            </p>
          </header>

          <section className="mb-8 max-w-6xl">
            <h2
              className="text-[12px] font-medium uppercase tracking-[0.08em] mb-4"
              style={{ color: "var(--md-on-surface-variant)" }}
            >
              Estado del ecosistema
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <StatusCard
                icon={<Microscope size={18} />}
                label="Registros Micro"
                value={microCount}
                hint="en este dispositivo"
                accent="var(--md-tertiary)"
              />
              <StatusCard
                icon={<FileText size={18} />}
                label="Guías de remisión"
                value={guiasCount}
                hint="archivos PDF"
                accent="#f9a825"
              />
              <StatusCard
                icon={<Sparkles size={18} />}
                label="Qualy AI"
                value={qualyMode}
                hint={qualyMode === "Azure" ? "Azure OpenAI" : "sin Azure configurado"}
                accent="var(--md-primary)"
              />
              <StatusCard
                icon={<FlaskConical size={18} />}
                label="Físico Químico"
                value={fqCount}
                hint={`${FQ_MODULES.length} módulos`}
                accent="#0288d1"
              />
              <StatusCard
                icon={<BarChart3 size={18} />}
                label="Vida útil"
                value={vidaUtilCount}
                hint="controles mensuales"
                accent="#2e7d32"
              />
            </div>
          </section>

          <section className="mb-10 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              <div
                className="lg:col-span-3 p-5 rounded-2xl border flex flex-col"
                style={{
                  background: "var(--md-surface-container-lowest)",
                  borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                  boxShadow: "var(--md-elevation-1)",
                }}
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <Activity size={16} style={{ color: "var(--md-primary)" }} />
                    <h3 className="text-[14px] font-medium" style={{ color: "var(--md-on-surface)" }}>
                      Actividad de registros
                    </h3>
                  </div>
                  <span
                    className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                    style={{ background: "var(--md-primary-container)", color: "var(--md-on-primary-container)" }}
                  >
                    Esta semana
                  </span>
                </div>
                <LineChart data={activityData} height={168} color="var(--md-primary)" />
                <p className="text-[11px] mt-3" style={{ color: "var(--md-on-surface-variant)" }}>
                  Volumen estimado a partir de los registros locales del dispositivo.
                </p>
              </div>

              <div
                className="lg:col-span-2 p-5 rounded-2xl border flex flex-col items-center"
                style={{
                  background: "var(--md-surface-container-lowest)",
                  borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                  boxShadow: "var(--md-elevation-1)",
                }}
              >
                <div className="flex items-center gap-2 self-start mb-3">
                  <TrendingUp size={16} style={{ color: "var(--md-primary)" }} />
                  <h3 className="text-[14px] font-medium" style={{ color: "var(--md-on-surface)" }}>
                    Distribución
                  </h3>
                </div>
                {distributionData.length > 0 ? (
                  <DonutChart data={distributionData} size={148} thickness={16} />
                ) : (
                  <div
                    className="flex-1 flex items-center justify-center py-10 text-[13px]"
                    style={{ color: "var(--md-on-surface-variant)" }}
                  >
                    Aún no hay registros
                  </div>
                )}
                {totalRegistros > 0 && (
                  <p className="text-[11px] mt-2 self-start" style={{ color: "var(--md-on-surface-variant)" }}>
                    {totalRegistros.toLocaleString()} registros en total
                  </p>
                )}
              </div>
            </div>
          </section>

          <section id="modulos" className="scroll-mt-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2
                className="text-[12px] font-medium uppercase tracking-[0.08em]"
                style={{ color: "var(--md-on-surface-variant)" }}
              >
                Módulos
              </h2>
              <span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                5 activos
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 max-w-6xl">
              <ModuleCard
                number="01"
                title="Microbiología"
                description="Registros diarios del laboratorio: ambientes, higiene, plagas, almacenes y monitoreo"
                href="/dashboard/microbiologia"
                icon="microscope"
                status="ready"
              />
              <ModuleCard
                number="02"
                title="Gestión de Guías"
                description="Archivo de guías de remisión de cacao organizadas por año y mes"
                href="/dashboard/guias"
                icon="folder"
                status="ready"
              />
              <ModuleCard
                number="03"
                title="Qualy AI"
                description="Asistente del laboratorio para consultas rápidas del ecosistema"
                href="/dashboard/qualy-ai"
                icon="ai"
                status="ready"
              />
              <ModuleCard
                number="04"
                title="Físico Químico"
                description="Análisis por producto (Excel RRF) y Registro de Prensas Torta Disco — todo en un solo sistema"
                href="/dashboard/fisico-quimico"
                icon="flask"
                status="ready"
              />
              <ModuleCard
                number="05"
                title="Estudio de vida útil"
                description="Comparativa multi-año base fija vs controles mensuales (Micro y Físico-químico) con gráfico 3D"
                href="/dashboard/estudio-vida-util"
                icon="chart"
                status="ready"
              />
            </div>
          </section>
        </div>

        <footer
          className="py-3.5 text-center text-[11px] border-t"
          style={{
            color: "var(--md-on-surface-variant)",
            borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
          }}
        >
          Exportadora RomEx S.A. — Quality Management System
        </footer>
      </main>
    </div>
  );
}

function StatusCard({
  icon,
  label,
  value,
  hint,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: number | string;
  hint: string;
  accent?: string;
}) {
  return (
    <div
      className="p-4 rounded-2xl border flex flex-col gap-1 transition-shadow hover:shadow-[var(--md-elevation-2)]"
      style={{
        background: "var(--md-surface-container-lowest)",
        borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
        boxShadow: "var(--md-elevation-1)",
      }}
    >
      <div className="flex items-center gap-2" style={{ color: accent || "var(--md-primary)" }}>
        {icon}
      </div>
      <p className="text-[22px] font-semibold leading-none mt-1.5 tabular-nums" style={{ color: "var(--md-on-surface)" }}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      <p className="text-[12.5px] font-medium" style={{ color: "var(--md-on-surface)" }}>
        {label}
      </p>
      <p className="text-[11px]" style={{ color: "var(--md-on-surface-variant)" }}>
        {hint}
      </p>
    </div>
  );
}
