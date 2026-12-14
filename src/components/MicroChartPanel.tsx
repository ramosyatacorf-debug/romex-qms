"use client";

import { useEffect, useMemo, useState } from "react";
import { X, CalendarRange, Layers, LayoutGrid } from "lucide-react";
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
  rangePresets?: Array<{ days: number; label: string }>;
}

function monthKey(iso: string): string {
  return iso && iso.length >= 7 ? iso.slice(0, 7) : "";
}

function monthLabel(key: string): string {
  if (!key || key.length < 7) return "Sin fecha";
  const [y, m] = key.split("-");
  return `${MESES[Number(m) - 1] || m} ${y}`;
}

function daysAgoIso(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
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
  rangePresets = [
    { days: 7, label: "Últimos 7 días" },
    { days: 15, label: "Últimos 15 días" },
  ],
}: MicroChartPanelProps) {
  const [mode, setMode] = useState<ChartFilterMode>(defaultMode);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [month, setMonth] = useState("");
  const [selectedLotes, setSelectedLotes] = useState<string[]>([]);
  const [activePreset, setActivePreset] = useState<number | null>(null);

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

  useEffect(() => {
    if (!open) return;
    setMode(defaultMode);
    setSelectedLotes([]);
    setActivePreset(null);
  }, [open, defaultMode]);

  const applyPreset = (days: number) => {
    setActivePreset(days);
    setFrom(daysAgoIso(days));
    setTo(new Date().toISOString().slice(0, 10));
  };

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
      return Array.from(byDay.values()).sort((a, b) =>
        (a.fechaAnalisis || "").localeCompare(b.fechaAnalisis || "")
      );
    }
    return list;
  }, [rows, mode, from, to, month, months, selectedLotes, xKey, mapRow]);

  const toggleLote = (lote: string) => {
    setSelectedLotes((prev) =>
      prev.includes(lote) ? prev.filter((x) => x !== lote) : [...prev, lote]
    );
  };

  if (!open) return null;

  const modeMeta: Record<ChartFilterMode, { label: string; icon: typeof CalendarRange }> = {
    range: { label: "Rango de fechas", icon: CalendarRange },
    month: { label: "Por mes", icon: LayoutGrid },
    lotes: { label: "Comparar lotes", icon: Layers },
  };

  const subtitle =
    mode === "range"
      ? from || to
        ? `${from || "…"} → ${to || "…"}`
        : "Seleccione desde / hasta"
      : mode === "month"
        ? monthLabel(month || months[0] || "")
        : selectedLotes.length
          ? `${selectedLotes.length} lote${selectedLotes.length === 1 ? "" : "s"}`
          : month
            ? `Todos los lotes · ${monthLabel(month)}`
            : "Todos los lotes del mes";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[94vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border shadow-xl p-4 sm:p-5"
        style={{ background: "var(--md-surface-container-lowest)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-1">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold truncate" style={{ color: "var(--md-on-surface)" }}>
              {title}
            </h3>
            <p className="text-[12px] mt-0.5" style={{ color: "var(--md-on-surface-variant)" }}>
              {subtitle} · {filtered.length} punto{filtered.length === 1 ? "" : "s"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 hover:bg-[var(--md-surface-container)]"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <p
          className="text-[11px] font-medium uppercase tracking-[0.08em] mt-3 mb-2"
          style={{ color: "var(--md-on-surface-variant)" }}
        >
          Vista del gráfico
        </p>
        <div className="flex flex-wrap gap-2 mb-4">
          {modes.map((m) => {
            const Meta = modeMeta[m];
            const Icon = Meta.icon;
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setActivePreset(null);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[12.5px] font-medium border transition-colors"
                style={
                  active
                    ? {
                        background: "var(--md-secondary-container)",
                        color: "var(--md-on-secondary-container)",
                        borderColor: "transparent",
                      }
                    : {
                        borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                        color: "var(--md-on-surface-variant)",
                      }
                }
              >
                <Icon size={14} />
                {Meta.label}
              </button>
            );
          })}
        </div>

        {mode === "range" && (
          <div className="mb-4 space-y-3">
            <div className="grid grid-cols-2 gap-3 max-w-md">
              <label className="block">
                <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                  Desde
                </span>
                <input
                  type="date"
                  value={from}
                  onChange={(e) => {
                    setFrom(e.target.value);
                    setActivePreset(null);
                  }}
                  className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px] outline-none"
                  style={{
                    borderColor: "var(--md-outline-variant)",
                    background: "var(--md-surface-container-low)",
                    color: "var(--md-on-surface)",
                  }}
                />
              </label>
              <label className="block">
                <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                  Hasta
                </span>
                <input
                  type="date"
                  value={to}
                  onChange={(e) => {
                    setTo(e.target.value);
                    setActivePreset(null);
                  }}
                  className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px] outline-none"
                  style={{
                    borderColor: "var(--md-outline-variant)",
                    background: "var(--md-surface-container-low)",
                    color: "var(--md-on-surface)",
                  }}
                />
              </label>
            </div>
            {rangePresets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {rangePresets.map((p) => (
                  <button
                    key={p.days}
                    type="button"
                    onClick={() => applyPreset(p.days)}
                    className="h-8 px-3 rounded-full text-[12px] font-medium border"
                    style={
                      activePreset === p.days
                        ? {
                            background: "var(--md-primary-container)",
                            color: "var(--md-on-primary-container)",
                            borderColor: "transparent",
                          }
                        : {
                            borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                            color: "var(--md-on-surface-variant)",
                          }
                    }
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                    setActivePreset(null);
                  }}
                  className="h-8 px-3 rounded-full text-[12px] font-medium"
                  style={{ color: "var(--md-primary)" }}
                >
                  Limpiar fechas
                </button>
              </div>
            )}
          </div>
        )}

        {(mode === "month" || mode === "lotes") && (
          <div className="mb-4">
            <p
              className="text-[11px] font-medium uppercase tracking-[0.06em] mb-2"
              style={{ color: "var(--md-on-surface-variant)" }}
            >
              Mes de análisis
            </p>
            <div className="flex flex-wrap gap-2">
              {months.length === 0 && (
                <span className="text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>
                  Sin fechas en los datos
                </span>
              )}
              {months.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setMonth(k);
                    setSelectedLotes([]);
                  }}
                  className="h-8 px-3 rounded-full text-[12px] font-medium border"
                  style={
                    month === k
                      ? {
                          background: "var(--md-primary-container)",
                          color: "var(--md-on-primary-container)",
                          borderColor: "transparent",
                        }
                      : {
                          borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                          color: "var(--md-on-surface)",
                        }
                  }
                >
                  {monthLabel(k)}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === "lotes" && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2 gap-2">
              <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                Lotes a comparar{" "}
                {selectedLotes.length
                  ? `(${selectedLotes.length} seleccionados)`
                  : "(todos del mes si no elige)"}
              </p>
              <div className="flex gap-2 shrink-0">
                {allLotes.length > 0 && selectedLotes.length < allLotes.length && (
                  <button
                    type="button"
                    className="text-[12px] font-medium"
                    style={{ color: "var(--md-primary)" }}
                    onClick={() => setSelectedLotes([...allLotes])}
                  >
                    Todos
                  </button>
                )}
                {selectedLotes.length > 0 && (
                  <button
                    type="button"
                    className="text-[12px] font-medium"
                    style={{ color: "var(--md-primary)" }}
                    onClick={() => setSelectedLotes([])}
                  >
                    Limpiar
                  </button>
                )}
              </div>
            </div>
            <div
              className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 rounded-xl border"
              style={{
                borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
                background: "var(--md-surface-container-low)",
              }}
            >
              {allLotes.length === 0 ? (
                <span className="text-[12px] px-1" style={{ color: "var(--md-on-surface-variant)" }}>
                  No hay lotes en este mes
                </span>
              ) : (
                allLotes.map((lote) => {
                  const active = selectedLotes.includes(lote);
                  return (
                    <button
                      key={lote}
                      type="button"
                      onClick={() => toggleLote(lote)}
                      className="h-7 px-2.5 rounded-lg text-[11px] font-medium border"
                      style={
                        active
                          ? {
                              background: "var(--md-primary)",
                              color: "var(--md-on-primary)",
                              borderColor: "transparent",
                            }
                          : {
                              borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                              opacity: selectedLotes.length && !active ? 0.5 : 1,
                              color: "var(--md-on-surface)",
                            }
                      }
                    >
                      {lote}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        <MicroLoteChart
          title={`${title}`}
          rows={filtered}
          height={height}
          xKey={mode === "lotes" || xKey === "lote" ? "lote" : xKey}
          showTypeSelector
          defaultType={defaultType}
          seriesALabel={seriesALabel}
          seriesBLabel={seriesBLabel}
        />

        <p className="text-[11px] mt-3 text-center" style={{ color: "var(--md-on-surface-variant)" }}>
          Tipo de gráfico: barras, líneas o circular · filtros no alteran la tabla de registros
        </p>
      </div>
    </div>
  );
}
