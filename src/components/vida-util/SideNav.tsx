"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  PanelLeft,
  PanelLeftClose,
  FlaskConical,
  Microscope,
  Home,
} from "lucide-react";
import RomexLogo from "@/components/RomexLogo";
import type { AreaMode } from "@/lib/vida-util/types";

interface SideNavProps {
  collapsed: boolean;
  area: AreaMode;
  onToggle: () => void;
  onAreaChange: (area: AreaMode) => void;
}

export default function SideNav({ collapsed, area, onToggle, onAreaChange }: SideNavProps) {
  return (
    <aside
      className={`hidden md:flex h-screen sticky top-0 shrink-0 flex-col transition-all duration-200 border-r ${
        collapsed ? "w-[72px]" : "w-[260px]"
      }`}
      style={{
        background: "var(--md-surface-container-low)",
        borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
      }}
    >
      <div
        className="h-[72px] px-3 flex items-center gap-2 border-b"
        style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}
      >
        {!collapsed && (
          <Link href="/dashboard" className="flex-1 flex items-center min-w-0 py-1">
            <RomexLogo width={180} height={48} className="w-full max-h-11" blendWhite priority />
          </Link>
        )}
        <button
          type="button"
          onClick={onToggle}
          className={`p-2 rounded-full hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] ${collapsed ? "mx-auto" : ""}`}
          title={collapsed ? "Expandir" : "Contraer"}
        >
          {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="flex-1 py-4 px-2.5 space-y-0.5 overflow-y-auto">
        <NavItem
          href="/dashboard"
          icon={<LayoutDashboard size={17} />}
          label="Portal QMS"
          collapsed={collapsed}
        />

        {!collapsed && (
          <p className="px-3 pt-4 pb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--md-on-surface-variant)]">
            Área de análisis
          </p>
        )}
        {collapsed && <div className="h-3" />}

        <NavItem
          href="/dashboard/estudio-vida-util"
          icon={<Home size={17} />}
          label="Inicio"
          active
          collapsed={collapsed}
        />
        <NavItem
          icon={<FlaskConical size={17} />}
          label="Físico químico"
          active={area === "fisico"}
          collapsed={collapsed}
          onClick={() => onAreaChange("fisico")}
        />
        <NavItem
          icon={<Microscope size={17} />}
          label="Microbiología"
          active={area === "micro"}
          collapsed={collapsed}
          onClick={() => onAreaChange("micro")}
        />
      </nav>

      <div
        className="px-3 py-3 border-t"
        style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}
      >
        <div className={`flex items-center gap-2.5 px-2 py-2 ${collapsed ? "justify-center" : ""}`}>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-semibold tracking-wide shrink-0"
            style={{
              background: "var(--md-secondary-container)",
              color: "var(--md-on-secondary-container)",
            }}
            aria-hidden
          >
            RR
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-[var(--md-on-surface)] truncate leading-tight">
                Rodrigo Ramos Yataco
              </p>
              <p className="text-[11px] text-[var(--md-on-surface-variant)]">Laboratorio</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

function NavItem({
  href,
  icon,
  label,
  active,
  collapsed,
  onClick,
}: {
  href?: string;
  icon: ReactNode;
  label: string;
  active?: boolean;
  collapsed?: boolean;
  onClick?: () => void;
}) {
  const className = `flex items-center gap-2.5 h-10 px-3 rounded-full text-[13px] font-medium transition-colors w-full text-left ${
    active
      ? "bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]"
      : "text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]"
  } ${collapsed ? "justify-center px-0" : ""}`;

  const inner = (
    <>
      <span className={active ? "text-[var(--md-primary)]" : "text-[var(--md-on-surface-variant)]"}>{icon}</span>
      {!collapsed && <span className="flex-1 truncate">{label}</span>}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className} title={label}>
        {inner}
      </button>
    );
  }
  return (
    <Link href={href || "#"} className={className} title={label}>
      {inner}
    </Link>
  );
}
