"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  Home,
  LogOut,
  PanelLeft,
  PanelLeftClose,
  BarChart3,
  FlaskConical,
  Microscope,
} from "lucide-react";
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
      className={`hidden md:flex shrink-0 flex-col transition-all duration-200 border-r ${
        collapsed ? "w-[72px]" : "w-[232px]"
      }`}
      style={{
        background: "var(--md-surface-container-low)",
        borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
      }}
    >
      <div className="px-4 pt-5 pb-4 flex items-center gap-2.5">
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/25 shrink-0">
              <BarChart3 size={20} strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-[var(--md-on-surface)] tracking-tight leading-none truncate">
                RomEx
              </p>
              <p className="text-[10px] text-[var(--md-on-surface-variant)] mt-0.5 leading-tight">
                Vida Útil
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          className="p-2 rounded-full hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)]"
          title={collapsed ? "Expandir" : "Contraer"}
        >
          {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="flex-1 px-2.5 space-y-0.5">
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
        <div className="pt-2">
          <NavItem
            href="/dashboard"
            icon={<LogOut size={17} />}
            label="Portal QMS"
            collapsed={collapsed}
          />
        </div>
      </nav>

      <div
        className="px-3 py-3 border-t"
        style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}
      >
        <div className={`flex items-center gap-2.5 px-2 py-2 rounded-xl ${collapsed ? "justify-center" : ""}`}>
          <div className="w-8 h-8 rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] flex items-center justify-center text-[12px] font-semibold shrink-0">
            R
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-[var(--md-on-surface)] truncate">Usuario</p>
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
  const className = `flex items-center gap-2.5 h-10 px-3 rounded-xl text-[13px] font-medium transition-colors w-full text-left ${
    active
      ? "bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]"
      : "text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)]"
  } ${collapsed ? "justify-center px-0" : ""}`;

  const inner = (
    <>
      <span className={active ? "text-[var(--md-primary)]" : "text-[var(--md-on-surface-variant)]"}>
        {icon}
      </span>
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
