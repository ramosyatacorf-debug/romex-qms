"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import type { MicroRow } from "@/lib/micro-types";
import MicroLoteChart, { type ChartKind } from "@/components/MicroLoteChart";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export type ChartFilterMode = "range" | "month" | "lotes";

export interface MicroChartPanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  rows: MicroRow[];
  modes?: ChartFilterMode[];
  defaultMode?: ChartFilterMode;
  xKey?: "parrilla" | "fecha" | "lote";
  defaultType?: ChartKind;
  seriesALabel?: string;
  seriesBLabel?: string;
  mapRow?: (r: MicroRow) => { a: number | null; b: number | null; label?: string };
  height?: number;
}

function monthKey(iso: string): string {
  return iso && iso.length >= 7 ? iso.slice(0, 7) : "";
}

function monthLabel(key: string): string {
  if (!key || key.length < 7) return "Sin fecha";
  const [y, m] = key.split("-");
  return `${MESES[Number(m) - 1] || m} ${y}`;
}

function aggregateByLote(rows: MicroRow[]): MicroRow[] {
  const map = new Map<string, { sumA: number; sumB: number; nA: number; nB: number; sample: MicroRow }>();
  for (const r of rows) {
    const lote = r.lote || "(sin lote)";
    const a = r.rtaw?.kind === "number" ? r.rtaw.value ?? null : r.rtaw?.kind === "lt" ? 0 : null;
    const b = r.mohos?.kind === "number" ? r.mohos.value ?? null : r.mohos?.kind === "lt" ? 0 : null;
    const cur = map.get(lote) || { sumA: 0, sumB: 0, nA: 0, nB: 0, sample: r };
    if (a != null) {
      cur.sumA += a;
      cur.nA += 1;
    }
    if (b != null) {
      cur.sumB += b;
      cur.nB += 1;
    }
    cur.sample = r;
    map.set(lote, cur);
  }
  return Array.from(map.entries()).map(([lote, v]) => ({
    ...v.sample,
    id: `agg-${lote}`,
    lote,
    parrilla: lote,
    rtaw: v.nA ? { kind: "number" as const, value: Math.round((v.sumA / v.nA) * 10) / 10 } : { kind: "empty" as const },
    mohos: v.nB ? { kind: "number" as const, value: Math.round((v.sumB / v.nB) * 10) / 10 } : { kind: "empty" as const },
  }));
}

export default function MicroChartPanel({
  open,
  onClose,
  title,
  rows,
  modes = ["range", "month"],
  defaultMode = "month",
  xKey = "fecha",
  defaultType = "bar",
  seriesALabel,
  seriesBLabel,
  mapRow,
  height = 280,
}: MicroChartPanelProps) {
  const [mode, setMode] = useState<ChartFilterMode>(defaultMode);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [month, setMonth] = useState("");
  const [selectedLotes, setSelectedLotes] = useState<string[]>([]);

  const months = useMemo(() => {
    const s = new Set<string>();
    for (const r of rows) {
      const k = monthKey(r.fechaAnalisis);
      if (k) s.add(k);
    }
    return Array.from(s).sort().reverse();
  }, [rows]);

  const allLotes = useMemo(() => {
    let list = rows;
    if (month) list = list.filter((r) => monthKey(r.fechaAnalisis) === month);
    return Array.from(new Set(list.map((r) => r.lote || "(sin lote)").filter(Boolean))).sort();
  }, [rows, month]);

  useEffect(() => {
    if (open && !month && months[0]) setMonth(months[0]);
  }, [open, months, month]);

  const filtered = useMemo(() => {
    let list = [...rows];
    if (mode === "range") {
      if (from) list = list.filter((r) => (r.fechaAnalisis || "") >= from);
      if (to) list = list.filter((r) => (r.fechaAnalisis || "") <= to);
    } else if (mode === "month") {
      const m = month || months[0];
      if (m) list = list.filter((r) => monthKey(r.fechaAnalisis) === m);
    } else if (mode === "lotes") {
      if (month) list = list.filter((r) => monthKey(r.fechaAnalisis) === month);
      if (selectedLotes.length) {
        const set = new Set(selectedLotes);
        list = list.filter((r) => set.has(r.lote || "(sin lote)"));
      }
    }

    if (mapRow) {
      list = list.map((r) => {
        const v = mapRow(r);
        return {
          ...r,
          rtaw: v.a != null ? { kind: "number" as const, value: v.a } : { kind: "empty" as const },
          mohos: v.b != null ? { kind: "number" as const, value: v.b } : { kind: "empty" as const },
          parrilla: v.label || r.parrilla || r.hora || r.codigoTanque || r.lote || "—",
        };
      });
    }

    if (mode === "lotes" || xKey === "lote") return aggregateByLote(list);

    if (xKey === "fecha") {
      const byDay = new Map<string, MicroRow>();
      for (const r of list) {
        const k = r.fechaAnalisis?.slice(0, 10) || "";
        if (!k) continue;
        if (!byDay.has(k)) byDay.set(k, r);
      }
      return Array.from(byDay.values()).sort((a, b) => (a.fechaAnalisis || "").localeCompare(b.fechaAnalisis || ""));
    }
    return list;
  }, [rows, mode, from, to, month, months, selectedLotes, xKey, mapRow]);

  const toggleLote = (lote: string) => {
    setSelectedLotes((prev) => (prev.includes(lote) ? prev.filter((x) => x !== lote) : [...prev, lote]));
  };

  if (!open) return null;

  const modeLabels: Record<ChartFilterMode, string> = {
    range: "Rango de fechas",
    month: "Por mes",
    lotes: "Comparar lotes",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45" onClick={onClose}>
      <div
        className="w-full sm:max-w-3xl max-h-[94vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border shadow-xl p-4"
        style={{ background: "var(--md-surface-container-lowest)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[15px] font-semibold" style={{ color: "var(--md-on-surface)" }}>{title}</h3>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)]" aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <p className="text-[11px] font-medium uppercase tracking-wide mb-2" style={{ color: "var(--md-on-surface-variant)" }}>Filtro</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {modes.map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className="h-8 px-3 rounded-full text-[12px] font-medium border" style={mode === m ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", color: "var(--md-on-surface-variant)" }}>
              {modeLabels[m]}
            </button>
          ))}
        </div>

        {mode === "range" && (
          <div className="grid grid-cols-2 gap-3 mb-4 max-w-md">
            <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Desde</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
            <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Hasta</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
          </div>
        )}

        {(mode === "month" || mode === "lotes") && (
          <div className="flex flex-wrap gap-2 mb-3">
            {months.map((k) => (
              <button key={k} type="button" onClick={() => setMonth(k)} className="h-8 px-3 rounded-full text-[12px] font-medium border" style={month === k ? { background: "var(--md-primary-container)", color: "var(--md-on-primary-container)", borderColor: "transparent" } : { borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
                {monthLabel(k)}
              </button>
            ))}
          </div>
        )}

        {mode === "lotes" && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Seleccione lotes a comparar {selectedLotes.length ? `(${selectedLotes.length})` : "(todos del mes)"}</p>
              <button type="button" className="text-[12px] font-medium" style={{ color: "var(--md-primary)" }} onClick={() => setSelectedLotes([])}>Limpiar</button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
              {allLotes.map((lote) => {
                const active = selectedLotes.includes(lote);
                return (
                  <button key={lote} type="button" onClick={() => toggleLote(lote)} className="h-7 px-2.5 rounded-lg text-[11px] font-medium border" style={active ? { background: "var(--md-primary)", color: "var(--md-on-primary)", borderColor: "transparent" } : { borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", opacity: selectedLotes.length && !active ? 0.55 : 1 }}>
                    {lote}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <MicroLoteChart
          title={`${title} · ${filtered.length} punto${filtered.length === 1 ? "" : "s"}`}
          rows={filtered}
          height={height}
          xKey={mode === "lotes" || xKey === "lote" ? "lote" : xKey}
          showTypeSelector
          defaultType={defaultType}
          seriesALabel={seriesALabel}
          seriesBLabel={seriesBLabel}
        />
      </div>
    </div>
  );
}
