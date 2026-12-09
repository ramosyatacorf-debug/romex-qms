"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import {
  ArrowUpRight,
  Bug,
  Thermometer,
  Users,
  Brush,
  Monitor,
  ShieldCheck,
  Package,
  Microscope,
  CalendarDays,
  Clock,
} from "lucide-react";

interface Modulo {
  id: number;
  title: string;
  description: string;
  href: string;
  ready: boolean;
  icon: ReactNode;
  tone: {
    container: string;
    accent: string;
  };
}

const MODULOS: Modulo[] = [
  {
    id: 1,
    title: "Enterobacterias",
    description: "Registro y control de Enterobacterias",
    href: "/dashboard/microbiologia/enterobacterias",
    ready: true,
    icon: <Bug size={18} strokeWidth={1.7} />,
    tone: {
      container: "bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]",
      accent: "var(--md-primary)",
    },
  },
  {
    id: 2,
    title: "Control de Ambiente",
    description: "Monitoreo y control del ambiente",
    href: "/dashboard/microbiologia/ambientes",
    ready: true,
    icon: <Thermometer size={18} strokeWidth={1.7} />,
    tone: {
      container: "bg-emerald-100 text-emerald-900",
      accent: "#2e7d32",
    },
  },
  {
    id: 3,
    title: "SS.HH.",
    description: "Control sanitario de SS.HH.",
    href: "/dashboard/microbiologia/sshh",
    ready: true,
    icon: <Users size={18} strokeWidth={1.7} />,
    tone: {
      container: "bg-sky-100 text-sky-900",
      accent: "#0288d1",
    },
  },
  {
    id: 4,
    title: "Plagas",
    description: "Control y monitoreo de plagas",
    href: "/dashboard/microbiologia/plagas",
    ready: true,
    icon: <Bug size={18} strokeWidth={1.7} />,
    tone: {
      container: "bg-orange-100 text-orange-900",
      accent: "#ef6c00",
    },
  },
  {
    id: 5,
    title: "Limpieza de Almacenes",
    description: "Control de limpieza de almacenes",
    href: "/dashboard/microbiologia/almacenes",
    ready: true,
    icon: <Brush size={18} strokeWidth={1.7} />,
    tone: {
      container: "bg-teal-100 text-teal-900",
      accent: "#00897b",
    },
  },
  {
    id: 6,
    title: "Monitoreo",
    description: "Seguimiento y control de monitoreos",
    href: "/dashboard/microbiologia/monitoreo",
    ready: true,
    icon: <Monitor size={18} strokeWidth={1.7} />,
    tone: {
      container: "bg-cyan-100 text-cyan-900",
      accent: "#0097a7",
    },
  },
  {
    id: 7,
    title: "PAC",
    description: "Control de Puntos Críticos (PAC)",
    href: "/dashboard/microbiologia/pac",
    ready: false,
    icon: <ShieldCheck size={18} strokeWidth={1.7} />,
    tone: {
      container: "bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)]",
      accent: "var(--md-outline)",
    },
  },
  {
    id: 8,
    title: "Grano",
    description: "Control de calidad de grano",
    href: "/dashboard/microbiologia/grano",
    ready: false,
    icon: <Package size={18} strokeWidth={1.7} />,
    tone: {
      container: "bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)]",
      accent: "var(--md-outline)",
    },
  },
  {
    id: 9,
    title: "Registros microbiológicos",
    description: "Torta, cocoa, prensa y más — lotes, parrillas y gráficos por lote",
    href: "/dashboard/microbiologia/registros",
    ready: true,
    icon: <Microscope size={18} strokeWidth={1.7} />,
    tone: {
      container: "bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]",
      accent: "var(--md-tertiary)",
    },
  },
];

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function MicrobiologiaHubPage() {
  const now = useClock();
  const fecha = now.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const hora = now.toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const readyCount = MODULOS.filter((m) => m.ready).length;

  return (
    <DashboardShell>
      <div className="min-h-screen flex flex-col" style={{ background: "var(--md-surface)" }}>
        {/* Header alineado al Portal */}
        <header
          className="h-[64px] backdrop-blur border-b px-5 sm:px-8 flex items-center justify-between gap-4"
          style={{
            background: "color-mix(in srgb, var(--md-surface-container-lowest) 92%, transparent)",
            borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
          }}
        >
          <div className="min-w-0">
            <p
              className="text-[11px] font-medium tracking-[0.08em] uppercase"
              style={{ color: "var(--md-on-surface-variant)" }}
            >
              Exportadora RomEx S.A.
            </p>
            <h1
              className="text-[20px] sm:text-[22px] font-normal tracking-tight leading-none mt-0.5"
              style={{ color: "var(--md-on-surface)" }}
            >
              Microbiología
            </h1>
          </div>

          <div
            className="hidden lg:flex items-center gap-4 text-[12.5px]"
            style={{ color: "var(--md-on-surface-variant)" }}
          >
            <span>Control, análisis y calidad en cada proceso</span>
            <span
              className="h-4 w-px"
              style={{ background: "var(--md-outline-variant)" }}
            />
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={14} />
              {fecha}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock size={14} />
              {hora}
            </span>
          </div>
        </header>

        <main className="flex-1 px-5 sm:px-8 py-7 sm:py-8">
          <div className="max-w-5xl">
            {/* Intro estilo Portal */}
            <header className="mb-8 max-w-2xl">
              <p
                className="text-[11px] font-medium tracking-[0.08em] uppercase mb-2"
                style={{ color: "var(--md-on-surface-variant)" }}
              >
                Área de análisis
              </p>
              <h2
                className="text-[24px] sm:text-[28px] font-normal tracking-tight mb-1.5 leading-tight"
                style={{ color: "var(--md-on-surface)" }}
              >
                Sistema de Microbiología
              </h2>
              <p className="text-[14px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                Selecciona el módulo que deseas gestionar. Cada uno abre su propio registro y control.
              </p>
            </header>

            <div className="flex items-center justify-between gap-3 mb-4">
              <h3
                className="text-[12px] font-medium uppercase tracking-[0.08em]"
                style={{ color: "var(--md-on-surface-variant)" }}
              >
                Módulos
              </h3>
              <span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                {readyCount} activos · {MODULOS.length - readyCount} en preparación
              </span>
            </div>

            <div id="modulos-grid" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {MODULOS.map((m) => (
                <ModuloCard key={m.id} modulo={m} />
              ))}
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
          <span>Sistema de Microbiología · RomEx QMS</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Sistema en línea
          </span>
        </footer>
      </div>
    </DashboardShell>
  );
}

function ModuloCard({ modulo }: { modulo: Modulo }) {
  const isSoon = !modulo.ready;

  const body = (
    <div
      className={`group relative flex flex-col min-h-[148px] p-5 transition-all duration-200 ${
        isSoon ? "opacity-55 cursor-default" : "cursor-pointer hover:shadow-[var(--md-elevation-2)]"
      }`}
      style={{
        background: "var(--md-surface-container-lowest)",
        borderRadius: "var(--md-radius-lg)",
        border: "1px solid color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
        boxShadow: isSoon ? "none" : "var(--md-elevation-1)",
      }}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <p
          className="text-[11px] font-medium tracking-[0.08em] uppercase pt-1"
          style={{ color: "var(--md-on-surface-variant)" }}
        >
          Módulo {String(modulo.id).padStart(2, "0")}
        </p>
        <div
          className={`w-10 h-10 flex items-center justify-center shrink-0 ${modulo.tone.container}`}
          style={{ borderRadius: "var(--md-radius-md)" }}
        >
          {modulo.icon}
        </div>
      </div>

      <h3
        className="text-[15px] font-medium leading-snug mb-1 tracking-tight"
        style={{ color: "var(--md-on-surface)" }}
      >
        {modulo.title}
      </h3>

      <p
        className="text-[13px] leading-relaxed line-clamp-2 flex-1"
        style={{ color: "var(--md-on-surface-variant)" }}
      >
        {modulo.description}
      </p>

      <div
        className="mt-4 pt-3 flex items-center justify-between"
        style={{
          borderTop: "1px solid color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
        }}
      >
        {isSoon ? (
          <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
            En preparación
          </span>
        ) : (
          <span
            className="text-[13px] font-medium transition-colors group-hover:opacity-100"
            style={{ color: "var(--md-on-surface-variant)" }}
          >
            Abrir módulo
          </span>
        )}
        {!isSoon && (
          <ArrowUpRight size={16} style={{ color: "var(--md-outline)" }} className="transition-colors" />
        )}
      </div>
    </div>
  );

  if (isSoon) return body;

  return (
    <Link href={modulo.href} className="block">
      {body}
    </Link>
  );
}
