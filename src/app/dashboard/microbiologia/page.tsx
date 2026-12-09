"use client";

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
    tone: { container: "bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]" },
  },
  {
    id: 2,
    title: "Control de Ambiente",
    description: "Monitoreo y control del ambiente",
    href: "/dashboard/microbiologia/ambientes",
    ready: true,
    icon: <Thermometer size={18} strokeWidth={1.7} />,
    tone: { container: "bg-emerald-100 text-emerald-900" },
  },
  {
    id: 3,
    title: "SS.HH.",
    description: "Control sanitario de SS.HH.",
    href: "/dashboard/microbiologia/sshh",
    ready: true,
    icon: <Users size={18} strokeWidth={1.7} />,
    tone: { container: "bg-sky-100 text-sky-900" },
  },
  {
    id: 4,
    title: "Plagas",
    description: "Control y monitoreo de plagas",
    href: "/dashboard/microbiologia/plagas",
    ready: true,
    icon: <Bug size={18} strokeWidth={1.7} />,
    tone: { container: "bg-orange-100 text-orange-900" },
  },
  {
    id: 5,
    title: "Limpieza de Almacenes",
    description: "Control de limpieza de almacenes",
    href: "/dashboard/microbiologia/almacenes",
    ready: true,
    icon: <Brush size={18} strokeWidth={1.7} />,
    tone: { container: "bg-teal-100 text-teal-900" },
  },
  {
    id: 6,
    title: "Monitoreo",
    description: "Seguimiento y control de monitoreos",
    href: "/dashboard/microbiologia/monitoreo",
    ready: true,
    icon: <Monitor size={18} strokeWidth={1.7} />,
    tone: { container: "bg-cyan-100 text-cyan-900" },
  },
  {
    id: 7,
    title: "PAC",
    description: "Control de Puntos Críticos (PAC)",
    href: "/dashboard/microbiologia/pac",
    ready: false,
    icon: <ShieldCheck size={18} strokeWidth={1.7} />,
    tone: { container: "bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)]" },
  },
  {
    id: 8,
    title: "Grano",
    description: "Control de calidad de grano",
    href: "/dashboard/microbiologia/grano",
    ready: false,
    icon: <Package size={18} strokeWidth={1.7} />,
    tone: { container: "bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)]" },
  },
  {
    id: 9,
    title: "Registros microbiológicos",
    description: "Torta, cocoa, prensa y más — lotes, parrillas y gráficos por lote",
    href: "/dashboard/microbiologia/registros",
    ready: true,
    icon: <Microscope size={18} strokeWidth={1.7} />,
    tone: { container: "bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]" },
  },
];

export default function MicrobiologiaHubPage() {
  const readyCount = MODULOS.filter((m) => m.ready).length;

  return (
    <DashboardShell>
      <div className="min-h-screen flex flex-col" style={{ background: "var(--md-surface)" }}>
        <main className="flex-1 px-5 sm:px-8 py-7 sm:py-8">
          <div className="max-w-7xl">
            <header className="mb-8 max-w-2xl">
              <h1
                className="text-[24px] sm:text-[28px] font-normal tracking-tight mb-1.5 leading-tight"
                style={{ color: "var(--md-on-surface)" }}
              >
                Microbiología
              </h1>
              <p className="text-[14px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                Selecciona el submódulo que deseas gestionar. Cada uno abre su propio registro y control.
              </p>
            </header>

            <div className="flex items-center justify-between gap-3 mb-4">
              <h2
                className="text-[12px] font-medium uppercase tracking-[0.08em]"
                style={{ color: "var(--md-on-surface-variant)" }}
              >
                Submódulos
              </h2>
              <span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                {readyCount} activos · {MODULOS.length - readyCount} en preparación
              </span>
            </div>

            <div
              id="modulos-grid"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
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
          <span>Microbiología · RomEx QMS</span>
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
          Submódulo {String(modulo.id).padStart(2, "0")}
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
          <span className="text-[13px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
            Abrir
          </span>
        )}
        {!isSoon && <ArrowUpRight size={16} style={{ color: "var(--md-outline)" }} />}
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
