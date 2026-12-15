"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  Save,
  Thermometer,
  X,
  Pencil,
  BarChart3,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import type { MicroRow, Turno } from "@/lib/micro-types";
import { emptyAssay, makeId } from "@/lib/micro-types";
import MicroChartPanel from "@/components/MicroChartPanel";

const STORAGE_KEY = "romex_micro_control_temperatura";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}.${m}.${y.slice(2)}` : iso;
}

function monthKey(iso: string): string {
  if (!iso || iso.length < 7) return "";
  return iso.slice(0, 7);
}

function monthLabel(key: string): string {
  if (!key || key.length < 7) return "Sin fecha";
  const [y, m] = key.split("-");
  return `${MESES[Number(m) - 1] || m} ${y}`;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export default function ControlTemperatura() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const raw = safeGetJSON<MicroRow[]>(STORAGE_KEY, []);
    if (Array.isArray(raw) && raw.length) setRows(raw);
    setReady(true);
  }, []);

  if (!ready) return <div className="p-8">Cargando…</div>;

  return (
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header className="sticky top-0 z-20 h-[64px] flex items-center gap-3 px-4 border-b" style={{ background: "var(--md-surface-container-low)" }}>
        <Link href="/dashboard/microbiologia/registros" className="p-2 rounded-full"><ArrowLeft size={18} /></Link>
        <Thermometer size={18} className="text-[var(--md-primary)]" />
        <div className="flex-1"><h1 className="text-[16px] font-medium">Control de temperatura</h1></div>
        <button type="button" onClick={() => setShowChart(true)} className="h-9 px-3 rounded-full border text-[13px]"><BarChart3 size={16} className="inline" /> Gráfico</button>
      </header>
      <main className="max-w-4xl mx-auto p-4">
        <p className="text-[13px] mb-4" style={{ color: "var(--md-on-surface-variant)" }}>{rows.length} registros · use el botón Gráfico para rango/mes</p>
        <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)" }}>
          <table className="w-full text-[12px]"><thead><tr style={{ background: "var(--md-surface-container)" }}>
            <th className="border px-2 py-2 text-left">FECHA</th><th className="border px-2 py-2 text-left">CÓD. TANQUE</th><th className="border px-2 py-2 text-right">T° TANQUE</th><th className="border px-2 py-2 text-right">T° TERM.</th><th className="border px-2 py-2 text-right">DIF.</th>
          </tr></thead><tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="border px-2 py-1">{fmtDate(r.fechaAnalisis)} {r.turno}</td>
                <td className="border px-2 py-1">{r.codigoTanque || "—"}</td>
                <td className="border px-2 py-1 text-right">{r.tempTanque ?? "—"}</td>
                <td className="border px-2 py-1 text-right">{r.tempTermometro ?? "—"}</td>
                <td className="border px-2 py-1 text-right">{r.diferencia ?? "—"}</td>
              </tr>
            ))}
          </tbody></table>
        </div>
      </main>
      <MicroChartPanel open={showChart} onClose={() => setShowChart(false)} title="Control temperatura · T°" rows={rows} modes={["range", "month"]} defaultMode="month" xKey="fecha" defaultType="line" seriesALabel="T° tanque" seriesBLabel="T° termómetro" mapRow={(r) => ({ a: r.tempTanque ?? null, b: r.tempTermometro ?? null, label: r.hora || r.codigoTanque || "—" })} />
    </div>
  );
}
