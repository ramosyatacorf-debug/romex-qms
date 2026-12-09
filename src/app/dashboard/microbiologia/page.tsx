"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import {
  ArrowRight,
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
  iconBg: string;
  iconColor: string;
  arrowBg: string;
}

const MODULOS: Modulo[] = [
  {
    id: 1,
    title: "Enterobacterias",
    description: "Registro y control de Enterobacterias",
    href: "/dashboard/microbiologia/enterobacterias",
    ready: true,
    icon: <Bug size={26} strokeWidth={1.6} />,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-500",
    arrowBg: "bg-blue-500",
  },
  {
    id: 2,
    title: "Control de Ambiente",
    description: "Monitoreo y control del ambiente",
    href: "/dashboard/microbiologia/ambientes",
    ready: true,
    icon: <Thermometer size={26} strokeWidth={1.6} />,
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-500",
    arrowBg: "bg-emerald-500",
  },
  {
    id: 3,
    title: "SS.HH.",
    description: "Control sanitario de SS.HH.",
    href: "/dashboard/microbiologia/sshh",
    ready: true,
    icon: <Users size={26} strokeWidth={1.6} />,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-500",
    arrowBg: "bg-blue-500",
  },
  {
    id: 4,
    title: "Plagas",
    description: "Control y monitoreo de plagas",
    href: "/dashboard/microbiologia/plagas",
    ready: true,
    icon: <Bug size={26} strokeWidth={1.6} />,
    iconBg: "bg-orange-100",
    iconColor: "text-orange-500",
    arrowBg: "bg-orange-500",
  },
  {
    id: 5,
    title: "Registro de Limpieza de Almacenes",
    description: "Control de limpieza de almacenes",
    href: "/dashboard/microbiologia/almacenes",
    ready: true,
    icon: <Brush size={26} strokeWidth={1.6} />,
    iconBg: "bg-teal-100",
    iconColor: "text-teal-500",
    arrowBg: "bg-teal-500",
  },
  {
    id: 6,
    title: "Monitoreo",
    description: "Seguimiento y control de monitoreos",
    href: "/dashboard/microbiologia/monitoreo",
    ready: true,
    icon: <Monitor size={26} strokeWidth={1.6} />,
    iconBg: "bg-cyan-100",
    iconColor: "text-cyan-600",
    arrowBg: "bg-cyan-500",
  },
  {
    id: 7,
    title: "PAC",
    description: "Control de Puntos Críticos (PAC)",
    href: "/dashboard/microbiologia/pac",
    ready: false,
    icon: <ShieldCheck size={26} strokeWidth={1.6} />,
    iconBg: "bg-indigo-100",
    iconColor: "text-indigo-500",
    arrowBg: "bg-indigo-500",
  },
  {
    id: 8,
    title: "Grano",
    description: "Control de calidad de grano",
    href: "/dashboard/microbiologia/grano",
    ready: false,
    icon: <Package size={26} strokeWidth={1.6} />,
    iconBg: "bg-amber-100",
    iconColor: "text-amber-500",
    arrowBg: "bg-amber-500",
  },
  {
    id: 9,
    title: "Registros microbiológicos",
    description: "Torta, cocoa, prensa y más — lotes, parrillas y gráficos por lote",
    href: "/dashboard/microbiologia/registros",
    ready: true,
    icon: <Microscope size={26} strokeWidth={1.6} />,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-500",
    arrowBg: "bg-blue-500",
  },
];

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    // 30s basta para fecha/hora; evita re-render del hub completo cada segundo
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
    second: "2-digit",
    hour12: false,
  });

  return (
    <DashboardShell>
      <div className="min-h-screen flex flex-col bg-[var(--md-surface)]">
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[64px] bg-white/80 backdrop-blur border-b border-slate-200/70 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] text-slate-400 font-medium">Exportadora RomEx S.A.</p>
            <h1 className="text-[22px] sm:text-[24px] font-bold text-[#1e3a8a] tracking-tight leading-none">
              Microbiología
            </h1>
          </div>

          <div className="hidden lg:flex items-center gap-5 text-[12.5px] text-slate-500">
            <span className="text-slate-400">Control, análisis y calidad en cada proceso</span>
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
            <div className="absolute right-10 top-8 w-40 h-40 rounded-full border-2 border-blue-400" />
            <div className="absolute right-28 top-24 w-24 h-24 rounded-full border border-blue-300" />
          </div>

          <div className="relative max-w-5xl">
            <h2 className="text-[22px] sm:text-[26px] font-bold text-[#1e3a8a] tracking-tight mb-1.5">
              Bienvenido al Sistema de Microbiología
            </h2>
            <p className="text-[14px] text-slate-500 mb-8">
              Seleccione el módulo que desea gestionar:
            </p>

            <div id="modulos-grid" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {MODULOS.map((m) => (
                <ModuloCard key={m.id} modulo={m} />
              ))}
            </div>
          </div>
        </main>

        <footer className="px-5 sm:px-8 py-3 flex items-center justify-between text-[11.5px] text-slate-400 border-t border-slate-200/60 bg-white/50">
          <span>Sistema de Microbiología · RomEx QMS</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Sistema en línea
          </span>
        </footer>
      </div>


    </div>
    </DashboardShell>
  );
}

function ModuloCard({ modulo }: { modulo: Modulo }) {
  const body = (
    <div
      className={`qms-card group relative rounded-2xl p-5 min-h-[118px] transition-all duration-200 ${
        modulo.ready
          ? "hover:shadow-[0_8px_30px_rgba(30,58,138,0.08)] hover:border-slate-200 cursor-pointer"
          : "opacity-50"
      }`}
    >
      <div className="flex items-start gap-4">
        <div
          className={`w-14 h-14 rounded-2xl ${modulo.iconBg} ${modulo.iconColor} flex items-center justify-center shrink-0`}
        >
          {modulo.icon}
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <h3 className="text-[15px] font-semibold text-slate-800 tracking-tight leading-snug">
            {modulo.id}. {modulo.title}
          </h3>
          <p className="text-[12.5px] text-slate-500 mt-1 leading-relaxed">{modulo.description}</p>
        </div>
        <div
          className={`w-8 h-8 rounded-full ${modulo.arrowBg} text-white flex items-center justify-center shrink-0 mt-1 opacity-90 group-hover:opacity-100 transition-opacity`}
        >
          <ArrowRight size={15} strokeWidth={2.2} />
        </div>
      </div>
      {!modulo.ready && (
        <p className="mt-3 text-[11px] font-medium text-slate-400">Próximamente</p>
      )}
    </div>
  );

  if (!modulo.ready) return body;
  return (
    <Link href={modulo.href} className="block">
      {body}
    </Link>
  );
}
