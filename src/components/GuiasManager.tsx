"use client";

/**
 * TEMPORAL: el conector no pudo subir el archivo completo (~31 KB).
 * Copia el contenido de artifacts/GuiasManager.tsx (proyecto Grok) aquí.
 * Archivos ya en el repo:
 * - src/lib/guias-types.ts
 * - src/components/GuiasModals.tsx
 * - package.json (pdf-lib)
 * - page.tsx carga este componente con dynamic()
 */
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";

export default function GuiasManager() {
  return (
    <DashboardShell>
      <div className="min-h-screen flex items-center justify-center p-8" style={{ background: "var(--md-surface)" }}>
        <div className="max-w-lg rounded-3xl border bg-white p-6 shadow-sm" style={{ borderColor: "var(--md-outline-variant)" }}>
          <h1 className="text-[18px] font-medium mb-2">Gestión de Guías — instalación pendiente</h1>
          <p className="text-[13px] text-slate-600 mb-3">
            Los tipos, modales y dependencias ya están en el repositorio. Falta el componente principal
            <code className="text-[12px]"> GuiasManager.tsx</code>.
          </p>
          <ol className="text-[13px] text-slate-700 list-decimal pl-5 space-y-1 mb-4">
            <li>Abre en el proyecto Grok el archivo <strong>artifacts/GuiasManager.tsx</strong></li>
            <li>Sustituye <code>src/components/GuiasManager.tsx</code> en romex-qms</li>
            <li>Ejecuta <code>npm install</code> (instala pdf-lib)</li>
            <li>Reinicia <code>npm run dev</code></li>
          </ol>
          <Link href="/dashboard" className="text-[13px] underline" style={{ color: "var(--md-primary)" }}>
            Volver al portal
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
