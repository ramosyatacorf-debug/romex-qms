"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Home,
  Settings,
  PanelLeftClose,
  PanelLeft,
  Microscope,
  FolderOpen,
  Folder,
  Search,
  Thermometer,
  Bug,
  FileText,
  Warehouse,
  Package,
  Activity,
  FlaskConical,
  LayoutGrid,
  LayoutDashboard,
  Layers,
  Beaker,
  Leaf,
  Gauge,
  Droplets,
  Clock3,
} from "lucide-react";
import QualyIcon from "@/components/QualyIcon";
import RomexLogo from "@/components/RomexLogo";
import { FQ_MODULES } from "@/lib/fq-modules";
import { MICRO_MODULES } from "@/lib/micro-modules";

interface SidebarProps {
  userName?: string;
  collapsed: boolean;
  onToggle: () => void;
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function NavLink({
  href,
  active,
  collapsed,
  icon,
  children,
}: {
  href: string;
  active: boolean;
  collapsed: boolean;
  icon: ReactNode;
  children: ReactNode;
}) {
  const className = `flex items-center gap-3 px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
    active
      ? "text-[var(--md-on-secondary-container)]"
      : "text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
  } ${collapsed ? "justify-center px-0" : ""}`;

  const style = active
    ? { background: "var(--md-secondary-container)", borderRadius: "var(--md-radius-full)" }
    : { borderRadius: "var(--md-radius-full)" };

  return (
    <Link href={href} title={typeof children === "string" ? children : undefined} className={className} style={style}>
      {icon}
      {!collapsed && <span className="truncate">{children}</span>}
    </Link>
  );
}

function PortalNav({ collapsed, pathname }: { collapsed: boolean; pathname: string }) {
  const onPortal = pathname === "/dashboard";
  return (
    <>
      <NavLink href="/dashboard" active={onPortal} collapsed={collapsed} icon={<Home size={18} strokeWidth={onPortal ? 2.2 : 1.8} className="shrink-0" />}>
        Portal
      </NavLink>
      <NavLink href="/dashboard#modulos" active={false} collapsed={collapsed} icon={<LayoutGrid size={18} strokeWidth={1.8} className="shrink-0" />}>
        Modulos
      </NavLink>
      <NavLink href="/dashboard/qualy-ai" active={pathname.startsWith("/dashboard/qualy-ai")} collapsed={collapsed} icon={<QualyIcon size={18} className="shrink-0" />}>
        Qualy AI
      </NavLink>
    </>
  );
}

function GuideNavInner({ collapsed }: { collapsed: boolean }) {
  const searchParams = useSearchParams();
  const vista = searchParams.get("vista") || "inicio";
  return (
    <>
      <NavLink href="/dashboard/guias?vista=inicio" active={vista === "inicio"} collapsed={collapsed} icon={<Home size={17} className="shrink-0" />}>
        Inicio
      </NavLink>
      {!collapsed && (
        <p className="px-3 pt-4 pb-1.5 text-[11px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--md-on-surface-variant)" }}>
          Navegacion
        </p>
      )}
      {collapsed && <div className="h-3" />}
      <NavLink href="/dashboard/guias?vista=carpetas" active={vista === "carpetas"} collapsed={collapsed} icon={<Folder size={17} className="shrink-0" />}>
        Carpetas
      </NavLink>
      <NavLink href="/dashboard/guias?vista=buscar" active={vista === "buscar"} collapsed={collapsed} icon={<Search size={17} className="shrink-0" />}>
        Buscar
      </NavLink>
      <NavLink href="/dashboard/guias?vista=compilados" active={vista === "compilados"} collapsed={collapsed} icon={<Layers size={17} className="shrink-0" />}>
        Compilados
      </NavLink>
      <div className="pt-2">
        <NavLink href="/dashboard" active={false} collapsed={collapsed} icon={<LayoutDashboard size={17} className="shrink-0" />}>
          Portal QMS
        </NavLink>
      </div>
    </>
  );
}

function GuideNav({ collapsed }: { collapsed: boolean }) {
  return (
    <Suspense fallback={<NavLink href="/dashboard/guias" active collapsed={collapsed} icon={<FolderOpen size={17} className="shrink-0" />}>Gestion de Guias</NavLink>}>
      <GuideNavInner collapsed={collapsed} />
    </Suspense>
  );
}

const MICRO_PRODUCT_ICONS: Record<string, ReactNode> = {
  "torta-estandar": <Beaker size={17} className="shrink-0" />,
  "torta-alcalina": <FlaskConical size={17} className="shrink-0" />,
  cocoa: <Leaf size={17} className="shrink-0" />,
  "cocoa-gourmet": <Leaf size={17} className="shrink-0" />,
  "torta-trozada-lima": <Beaker size={17} className="shrink-0" />,
  prensa: <Gauge size={17} className="shrink-0" />,
  licor: <Droplets size={17} className="shrink-0" />,
  plaguicidas: <Bug size={17} className="shrink-0" />,
  recuperaciones: <Microscope size={17} className="shrink-0" />,
  "control-temperatura": <Thermometer size={17} className="shrink-0" />,
};

function MicroNav({ collapsed, pathname }: { collapsed: boolean; pathname: string }) {
  const onRegistros = pathname.startsWith("/dashboard/microbiologia/registros");
  const isModuleHome = pathname === "/dashboard/microbiologia";

  const classicItems = [
    { href: "/dashboard/microbiologia", label: "Inicio", icon: <Home size={17} className="shrink-0" />, exact: true },
    { href: "/dashboard/microbiologia/registros", label: "Registros micro", icon: <Microscope size={17} className="shrink-0" /> },
    { href: "/dashboard/microbiologia/enterobacterias", label: "Enterobacterias", icon: <FileText size={17} className="shrink-0" /> },
    { href: "/dashboard/microbiologia/ambientes", label: "Ambientes", icon: <Thermometer size={17} className="shrink-0" /> },
    { href: "/dashboard/microbiologia/sshh", label: "SS.HH.", icon: <ClipboardIcon /> },
    { href: "/dashboard/microbiologia/plagas", label: "Plagas", icon: <Bug size={17} className="shrink-0" /> },
    { href: "/dashboard/microbiologia/almacenes", label: "Almacenes", icon: <Warehouse size={17} className="shrink-0" /> },
    { href: "/dashboard/microbiologia/monitoreo", label: "Monitoreo", icon: <Activity size={17} className="shrink-0" /> },
    { href: "/dashboard/microbiologia/pac", label: "PAC", icon: <FileText size={17} className="shrink-0" /> },
    { href: "/dashboard/microbiologia/grano", label: "Grano", icon: <Package size={17} className="shrink-0" /> },
  ];

  return (
    <>
      <Link
        href="/dashboard/microbiologia"
        title="Volver a Microbiologia"
        className={`flex items-center gap-3 px-3 py-2.5 text-[13px] font-medium transition-colors ${collapsed ? "justify-center px-0" : ""}`}
        style={{
          color: isModuleHome ? "var(--md-on-secondary-container)" : "var(--md-on-surface-variant)",
          borderRadius: "var(--md-radius-full)",
          background: isModuleHome ? "var(--md-secondary-container)" : undefined,
        }}
      >
        <Microscope size={17} className="shrink-0" />
        {!collapsed && <span>Microbiologia</span>}
      </Link>

      <NavLink href="/dashboard" active={false} collapsed={collapsed} icon={<LayoutDashboard size={17} className="shrink-0" />}>
        Portal QMS
      </NavLink>

      {!collapsed && (
        <div className="px-3 py-2 mb-1 mt-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--md-on-surface-variant)" }}>
            Area de analisis
          </p>
        </div>
      )}
      {collapsed && <div className="h-2" />}

      {onRegistros ? (
        <>
          <NavLink
            href="/dashboard/microbiologia/registros"
            active={pathname === "/dashboard/microbiologia/registros"}
            collapsed={collapsed}
            icon={<Microscope size={17} className="shrink-0" />}
          >
            Todos los productos
          </NavLink>
          {MICRO_MODULES.map((m) => {
            const href = "/dashboard/microbiologia/registros/" + m.slug;
            const active = pathname === href || pathname.startsWith(href + "/");
            const icon = MICRO_PRODUCT_ICONS[m.slug] || <Beaker size={17} className="shrink-0" />;
            if (!m.ready) {
              return (
                <div
                  key={m.slug}
                  className={`flex items-center gap-3 px-3 py-2.5 text-[13.5px] font-medium opacity-50 ${collapsed ? "justify-center px-0" : ""}`}
                  style={{ color: "var(--md-on-surface-variant)", borderRadius: "var(--md-radius-full)" }}
                  title={m.title + " · Proximamente"}
                >
                  {icon}
                  {!collapsed && (
                    <span className="truncate flex items-center gap-1.5">
                      {m.title}
                      <Clock3 size={12} className="opacity-70" />
                    </span>
                  )}
                </div>
              );
            }
            return (
              <NavLink key={m.slug} href={href} active={active} collapsed={collapsed} icon={icon}>
                {m.title}
              </NavLink>
            );
          })}
        </>
      ) : (
        (isModuleHome
          ? classicItems.filter((i) => !i.exact)
          : classicItems.filter((i) => !i.exact && pathname.startsWith(i.href))
        ).map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <NavLink key={item.href} href={item.href} active={active} collapsed={collapsed} icon={item.icon}>
              {item.label}
            </NavLink>
          );
        })
      )}
    </>
  );
}

function ClipboardIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    </svg>
  );
}

function FqNav({ collapsed, pathname }: { collapsed: boolean; pathname: string }) {
  const isModuleHome = pathname === "/dashboard/fisico-quimico";
  const current = FQ_MODULES.find((module) => pathname === "/dashboard/fisico-quimico/" + module.slug);
  return (
    <>
      <Link
        href="/dashboard/fisico-quimico"
        title="Volver a Fisico Quimico"
        className={"flex items-center gap-3 px-3 py-2.5 text-[13px] font-medium transition-colors " + (collapsed ? "justify-center px-0" : "")}
        style={{
          color: isModuleHome ? "var(--md-on-secondary-container)" : "var(--md-on-surface-variant)",
          borderRadius: "var(--md-radius-full)",
          background: isModuleHome ? "var(--md-secondary-container)" : undefined,
        }}
      >
        <FlaskConical size={17} className="shrink-0" />
        {!collapsed && <span>Fisico Quimico</span>}
      </Link>
      <NavLink href="/dashboard" active={false} collapsed={collapsed} icon={<LayoutDashboard size={17} className="shrink-0" />}>
        Portal QMS
      </NavLink>
      {!collapsed && (
        <div className="px-3 py-2 mb-1 mt-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--md-on-surface-variant)" }}>
            Area de analisis
          </p>
        </div>
      )}
      {(isModuleHome ? FQ_MODULES : current ? [current] : []).map((module) => {
        const href = "/dashboard/fisico-quimico/" + module.slug;
        return (
          <NavLink key={module.slug} href={href} active={pathname === href} collapsed={collapsed} icon={<FlaskConical size={17} className="shrink-0" />}>
            {module.title}
          </NavLink>
        );
      })}
    </>
  );
}

function QualyNav({ collapsed }: { collapsed: boolean }) {
  return (
    <>
      <NavLink href="/dashboard" active={false} collapsed={collapsed} icon={<LayoutDashboard size={17} className="shrink-0" />}>
        Portal QMS
      </NavLink>
      {!collapsed && (
        <div className="px-3 py-2 mb-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--md-on-surface-variant)" }}>
            Asistente
          </p>
        </div>
      )}
      <NavLink href="/dashboard/qualy-ai" active collapsed={collapsed} icon={<QualyIcon size={17} className="shrink-0" />}>
        Conversacion
      </NavLink>
    </>
  );
}

export default function Sidebar({ userName = "Rodrigo Ramos Yataco", collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const isMicro = pathname.startsWith("/dashboard/microbiologia");
  const isFq = pathname.startsWith("/dashboard/fisico-quimico");
  const isQualy = pathname.startsWith("/dashboard/qualy-ai");
  const isGuide = pathname.startsWith("/dashboard/guias");
  const isPortal = pathname === "/dashboard";
  const initials = initialsFromName(userName);

  return (
    <aside
      className={`h-screen sticky top-0 flex flex-col shrink-0 transition-all duration-300 ease-in-out ${collapsed ? "w-[72px]" : "w-[260px]"}`}
      style={{
        background: "var(--md-surface-container-low)",
        borderRight: "1px solid color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
      }}
    >
      <div className="h-[72px] flex items-center gap-2 px-3" style={{ borderBottom: "1px solid color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
        {!collapsed && (
          <Link href="/dashboard" className="flex-1 flex items-center min-w-0 py-1">
            <RomexLogo width={180} height={48} className="w-full max-h-11" blendWhite priority />
          </Link>
        )}
        <button
          type="button"
          onClick={onToggle}
          className={`p-2 transition-colors shrink-0 hover:bg-[var(--md-surface-container)] ${collapsed ? "mx-auto" : ""}`}
          style={{ color: "var(--md-on-surface-variant)", borderRadius: "var(--md-radius-full)" }}
          title={collapsed ? "Expandir menu" : "Ocultar menu"}
        >
          {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="flex-1 py-4 px-2.5 space-y-0.5 overflow-y-auto">
        {isPortal && <PortalNav collapsed={collapsed} pathname={pathname} />}
        {isGuide && <GuideNav collapsed={collapsed} />}
        {isMicro && <MicroNav collapsed={collapsed} pathname={pathname} />}
        {isFq && <FqNav collapsed={collapsed} pathname={pathname} />}
        {isQualy && <QualyNav collapsed={collapsed} />}
      </nav>

      <div className="p-2.5" style={{ borderTop: "1px solid color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
        {isPortal && (
          <Link
            href="/dashboard"
            title="Configuraciones"
            className={`flex items-center gap-3 px-3 py-2.5 text-[13.5px] font-medium transition-colors hover:bg-[var(--md-surface-container)] mb-0.5 ${collapsed ? "justify-center px-0" : ""}`}
            style={{ color: "var(--md-on-surface-variant)", borderRadius: "var(--md-radius-full)" }}
          >
            <Settings size={18} strokeWidth={1.8} className="shrink-0" />
            {!collapsed && <span>Configuraciones</span>}
          </Link>
        )}
        <div className={`flex items-center gap-3 px-3 py-2 ${collapsed ? "justify-center px-0" : ""}`} title={userName}>
          <div
            className="w-8 h-8 flex items-center justify-center shrink-0 text-[12px] font-semibold tracking-wide"
            style={{
              borderRadius: "var(--md-radius-full)",
              background: "var(--md-secondary-container)",
              color: "var(--md-on-secondary-container)",
            }}
            aria-hidden
          >
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium truncate leading-tight" style={{ color: "var(--md-on-surface)" }}>
                {userName}
              </p>
              <p className="text-[11px] truncate" style={{ color: "var(--md-on-surface-variant)" }}>
                Laboratorio
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
