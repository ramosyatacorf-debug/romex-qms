"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Beaker, Eye, Plus, Save, Search, Trash2, X } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";

const STORAGE_KEY = "romex_fq_nibs_cascara";
const inputCls =
  "w-full h-10 px-3 rounded-xl border border-slate-200/90 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10";
const smallInputCls =
  "w-full min-w-[86px] h-9 px-2 rounded-lg border border-slate-200 bg-white text-[12px] text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10";

type CommonData = {
  date: string;
  time: string;
  lot: string;
  feedSpeed: number | null;
  tankCode: string;
};
type ShellWindow = {
  windowNo: number;
  sampleWeight: number | null;
  shellWeight: number | null;
  impurityWeight: number | null;
};
type NibWindow = {
  windowNo: number;
  sampleWeight: number | null;
  nibWeight: number | null;
  stuckNibWeight: number | null;
};
type ShellAnalysis = CommonData & {
  roastTemp1: number | null;
  roastTemp2: number | null;
  windows: ShellWindow[];
};
type NibAnalysis = CommonData & { windows: NibWindow[] };
type AnalysisRecord = {
  id: string;
  shell: ShellAnalysis | null;
  nibs: NibAnalysis | null;
  createdAt: string;
};
type View = "lista" | "nuevo" | "ver";

function makeId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // Fall through to the local identifier.
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function text(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function numberOrNull(value: unknown): number | null {
  if (value == null || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

function parseInputNumber(value: string): number | null {
  if (!value) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function commonData(raw: Record<string, unknown>): CommonData {
  return {
    date: text(raw.date),
    time: text(raw.time),
    lot: text(raw.lot),
    feedSpeed: numberOrNull(raw.feedSpeed),
    tankCode: text(raw.tankCode),
  };
}

function normalizeShell(raw: unknown): ShellAnalysis | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const windows = Array.isArray(data.windows)
    ? data.windows.map((item, index) => {
        const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
        return {
          windowNo: numberOrNull(row.windowNo) ?? index + 3,
          sampleWeight: numberOrNull(row.sampleWeight),
          shellWeight: numberOrNull(row.shellWeight),
          impurityWeight: numberOrNull(row.impurityWeight),
        };
      })
    : [];
  return {
    ...commonData(data),
    roastTemp1: numberOrNull(data.roastTemp1),
    roastTemp2: numberOrNull(data.roastTemp2),
    windows,
  };
}

function normalizeNibs(raw: unknown): NibAnalysis | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const windows = Array.isArray(data.windows)
    ? data.windows.map((item, index) => {
        const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
        return {
          windowNo: numberOrNull(row.windowNo) ?? index + 4,
          sampleWeight: numberOrNull(row.sampleWeight),
          nibWeight: numberOrNull(row.nibWeight),
          stuckNibWeight: numberOrNull(row.stuckNibWeight),
        };
      })
    : [];
  return { ...commonData(data), windows };
}

function normalizeRecord(raw: unknown): AnalysisRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const shell = normalizeShell(data.shell);
  const nibs = normalizeNibs(data.nibs);
  if (!shell && !nibs) return null;
  return {
    id: text(data.id) || makeId(),
    shell,
    nibs,
    createdAt: text(data.createdAt),
  };
}

function loadRecords(): AnalysisRecord[] {
  const raw = safeGetJSON<unknown>(STORAGE_KEY, []);
  return Array.isArray(raw)
    ? raw.map(normalizeRecord).filter((record): record is AnalysisRecord => record !== null)
    : [];
}

function emptyShell(): ShellAnalysis {
  return {
    date: "",
    time: "",
    lot: "",
    feedSpeed: null,
    tankCode: "",
    roastTemp1: null,
    roastTemp2: null,
    windows: [3, 4, 5, 6].map((windowNo) => ({
      windowNo,
      sampleWeight: null,
      shellWeight: null,
      impurityWeight: null,
    })),
  };
}

function emptyNibs(): NibAnalysis {
  return {
    date: "",
    time: "",
    lot: "",
    feedSpeed: null,
    tankCode: "",
    windows: [4, 5, 6, 7].map((windowNo) => ({
      windowNo,
      sampleWeight: null,
      nibWeight: null,
      stuckNibWeight: null,
    })),
  };
}

function emptyForm() {
  return { shell: emptyShell(), nibs: emptyNibs() };
}

function percent(weight: number | null, sampleWeight: number | null): number | null {
  if (weight == null || sampleWeight == null || sampleWeight <= 0) return null;
  const result = (weight * 100) / sampleWeight;
  return Number.isFinite(result) ? result : null;
}

function average(values: Array<number | null>): number | null {
  const valid = values.filter((value): value is number => value != null && Number.isFinite(value));
  return valid.length ? valid.reduce((total, value) => total + value, 0) / valid.length : null;
}

function formatPercent(value: number | null): string {
  return value == null ? "—" : value.toFixed(2) + "%";
}

function formatWeight(value: number | null): string {
  return value == null ? "—" : value.toFixed(3);
}

function formatDate(value: string): string {
  const parts = value.slice(0, 10).split("-");
  return parts.length === 3 && parts[0] && parts[1] && parts[2]
    ? parts[2] + "/" + parts[1] + "/" + parts[0]
    : "—";
}

function hasShellInput(section: ShellAnalysis): boolean {
  return Boolean(
    section.date ||
      section.time ||
      section.lot.trim() ||
      section.tankCode.trim() ||
      section.feedSpeed != null ||
      section.roastTemp1 != null ||
      section.roastTemp2 != null ||
      section.windows.some(
        (row) =>
          row.sampleWeight != null || row.shellWeight != null || row.impurityWeight != null
      )
  );
}

function hasNibsInput(section: NibAnalysis): boolean {
  return Boolean(
    section.date ||
      section.time ||
      section.lot.trim() ||
      section.tankCode.trim() ||
      section.feedSpeed != null ||
      section.windows.some(
        (row) => row.sampleWeight != null || row.nibWeight != null || row.stuckNibWeight != null
      )
  );
}

function hasShellWindowInput(row: ShellWindow): boolean {
  return row.sampleWeight != null || row.shellWeight != null || row.impurityWeight != null;
}

function hasNibWindowInput(row: NibWindow): boolean {
  return row.sampleWeight != null || row.nibWeight != null || row.stuckNibWeight != null;
}

function validateShell(section: ShellAnalysis): string | null {
  if (!hasShellInput(section)) return null;
  if (!section.date || !section.lot.trim()) {
    return "Completa la fecha y el lote/zona de Cáscara en nibs.";
  }
  const rows = section.windows.filter(hasShellWindowInput);
  if (!rows.length) return "Ingresa al menos una medición de Cáscara en nibs.";
  if (
    rows.some(
      (row) =>
        row.sampleWeight == null ||
        row.sampleWeight <= 0 ||
        row.shellWeight == null ||
        row.shellWeight < 0 ||
        row.impurityWeight == null ||
        row.impurityWeight < 0
    )
  ) {
    return "Completa el peso de muestra, cáscara e impureza de cada ventana iniciada.";
  }
  return null;
}

function validateNibs(section: NibAnalysis): string | null {
  if (!hasNibsInput(section)) return null;
  if (!section.date || !section.lot.trim()) {
    return "Completa la fecha y el lote/zona de Nibs en cáscara.";
  }
  const rows = section.windows.filter(hasNibWindowInput);
  if (!rows.length) return "Ingresa al menos una medición de Nibs en cáscara.";
  if (
    rows.some(
      (row) =>
        row.sampleWeight == null ||
        row.sampleWeight <= 0 ||
        row.nibWeight == null ||
        row.nibWeight < 0 ||
        row.stuckNibWeight == null ||
        row.stuckNibWeight < 0
    )
  ) {
    return "Completa el peso de muestra, nibs y nibs pegados de cada ventana iniciada.";
  }
  return null;
}

function shellAverage(section: ShellAnalysis | null): number | null {
  return section
    ? average(section.windows.map((row) => percent(row.shellWeight, row.sampleWeight)))
    : null;
}

function nibAverage(section: NibAnalysis | null): number | null {
  return section
    ? average(section.windows.map((row) => percent(row.nibWeight, row.sampleWeight)))
    : null;
}

function recordDate(record: AnalysisRecord): string {
  const left = record.shell?.date || "";
  const right = record.nibs?.date || "";
  if (left && right && left !== right) {
    return formatDate(left) + " · " + formatDate(right);
  }
  return formatDate(left || right);
}

function recordLot(record: AnalysisRecord): string {
  const left = record.shell?.lot.trim() || "";
  const right = record.nibs?.lot.trim() || "";
  if (left && right && left !== right) return "Cáscara: " + left + " · Nibs: " + right;
  return left || right || "—";
}

function recordSearchText(record: AnalysisRecord): string {
  return [
    record.shell?.lot,
    record.shell?.tankCode,
    record.nibs?.lot,
    record.nibs?.tankCode,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function Th({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <th
      className={
        "px-2.5 py-2 text-left text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 whitespace-nowrap border-b border-slate-200 bg-slate-50 " +
        className
      }
    >
      {children}
    </th>
  );
}

function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <td
      className={
        "px-2.5 py-2 text-[12px] text-slate-800 whitespace-nowrap border-b border-slate-100 " +
        className
      }
    >
      {children}
    </td>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-medium text-slate-600 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="p-3 rounded-xl border border-slate-200/80 bg-white">
      <p className="text-[20px] font-semibold leading-none text-slate-900">{value}</p>
      <p className="text-[11px] text-slate-500 mt-1">{label}</p>
    </div>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex items-start gap-3 mb-4">
      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
        <Beaker size={18} />
      </div>
      <div>
        <h2 className="text-[15px] font-semibold text-slate-800">{title}</h2>
        <p className="text-[12px] text-slate-500 mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}

function MetricInput({
  value,
  onChange,
  readOnly = false,
  step = "0.001",
  min = 0,
}: {
  value: number | string | null;
  onChange?: (value: number | null) => void;
  readOnly?: boolean;
  step?: string;
  min?: number;
}) {
  if (readOnly) {
    return (
      <input
        readOnly
        value={typeof value === "number" ? formatPercent(value) : value ?? ""}
        className={smallInputCls + " bg-slate-50 text-slate-600"}
      />
    );
  }
  return (
    <input
      type="number"
      min={min}
      step={step}
      value={value ?? ""}
      onChange={(event) => onChange?.(parseInputNumber(event.target.value))}
      className={smallInputCls}
    />
  );
}

export default function NibsCascaraPage() {
  const [records, setRecords] = useState<AnalysisRecord[]>([]);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("lista");
  const [form, setForm] = useState(emptyForm);
  const [selected, setSelected] = useState<AnalysisRecord | null>(null);
  const [query, setQuery] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    setRecords(loadRecords());
    setReady(true);
  }, []);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return records
      .filter((record) => !search || recordSearchText(record).includes(search))
      .sort((a, b) => {
        const dateA = a.shell?.date || a.nibs?.date || a.createdAt;
        const dateB = b.shell?.date || b.nibs?.date || b.createdAt;
        return dateB.localeCompare(dateA);
      });
  }, [records, query]);

  const stats = useMemo(() => {
    const shellValues: number[] = [];
    const nibValues: number[] = [];
    let shellCount = 0;
    let nibCount = 0;
    for (const record of records) {
      if (record.shell) {
        shellCount++;
        for (const row of record.shell.windows) {
          const value = percent(row.shellWeight, row.sampleWeight);
          if (value != null) shellValues.push(value);
        }
      }
      if (record.nibs) {
        nibCount++;
        for (const row of record.nibs.windows) {
          const value = percent(row.nibWeight, row.sampleWeight);
          if (value != null) nibValues.push(value);
        }
      }
    }
    return {
      total: records.length,
      shellCount,
      nibCount,
      shellAverage: average(shellValues),
      nibAverage: average(nibValues),
    };
  }, [records]);

  const setShellField = (key: keyof ShellAnalysis, value: string | number | null) => {
    setForm((current) => ({
      ...current,
      shell: { ...current.shell, [key]: value } as ShellAnalysis,
    }));
  };

  const setNibField = (key: keyof NibAnalysis, value: string | number | null) => {
    setForm((current) => ({
      ...current,
      nibs: { ...current.nibs, [key]: value } as NibAnalysis,
    }));
  };

  const updateShellWindow = (index: number, key: keyof ShellWindow, value: number | null) => {
    setForm((current) => ({
      ...current,
      shell: {
        ...current.shell,
        windows: current.shell.windows.map((row, rowIndex) =>
          rowIndex === index ? { ...row, [key]: value } : row
        ),
      },
    }));
  };

  const updateNibWindow = (index: number, key: keyof NibWindow, value: number | null) => {
    setForm((current) => ({
      ...current,
      nibs: {
        ...current.nibs,
        windows: current.nibs.windows.map((row, rowIndex) =>
          rowIndex === index ? { ...row, [key]: value } : row
        ),
      },
    }));
  };

  const addShellWindow = () => {
    setForm((current) => {
      const nextWindow = Math.max(0, ...current.shell.windows.map((row) => row.windowNo)) + 1;
      return {
        ...current,
        shell: {
          ...current.shell,
          windows: [
            ...current.shell.windows,
            { windowNo: nextWindow, sampleWeight: null, shellWeight: null, impurityWeight: null },
          ],
        },
      };
    });
  };

  const addNibWindow = () => {
    setForm((current) => {
      const nextWindow = Math.max(0, ...current.nibs.windows.map((row) => row.windowNo)) + 1;
      return {
        ...current,
        nibs: {
          ...current.nibs,
          windows: [
            ...current.nibs.windows,
            { windowNo: nextWindow, sampleWeight: null, nibWeight: null, stuckNibWeight: null },
          ],
        },
      };
    });
  };

  const startNew = () => {
    setForm(emptyForm());
    setSaveError("");
    setView("nuevo");
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = validateShell(form.shell) || validateNibs(form.nibs);
    if (error) {
      setSaveError(error);
      return;
    }
    const shell = hasShellInput(form.shell)
      ? {
          ...form.shell,
          lot: form.shell.lot.trim(),
          tankCode: form.shell.tankCode.trim(),
          windows: form.shell.windows.filter(hasShellWindowInput),
        }
      : null;
    const nibs = hasNibsInput(form.nibs)
      ? {
          ...form.nibs,
          lot: form.nibs.lot.trim(),
          tankCode: form.nibs.tankCode.trim(),
          windows: form.nibs.windows.filter(hasNibWindowInput),
        }
      : null;
    if (!shell && !nibs) {
      setSaveError("Completa por lo menos una de las dos secciones de análisis.");
      return;
    }
    const nextRecord: AnalysisRecord = {
      id: makeId(),
      shell,
      nibs,
      createdAt: new Date().toISOString(),
    };
    const next = [nextRecord, ...records];
    const result = safeSetJSON(STORAGE_KEY, next);
    if (!result.ok) {
      setSaveError(result.error || "No se pudo guardar el registro.");
      return;
    }
    setRecords(next);
    setForm(emptyForm());
    setSaveError("");
    setView("lista");
  };

  const deleteRecord = (id: string) => {
    if (!confirm("¿Eliminar este registro de análisis?")) return;
    const next = records.filter((record) => record.id !== id);
    const result = safeSetJSON(STORAGE_KEY, next);
    if (!result.ok) {
      alert(result.error || "No se pudo eliminar el registro.");
      return;
    }
    setRecords(next);
    setSelected(null);
    setView("lista");
  };

  return (
    <DashboardShell>
    <div className="min-h-screen bg-[var(--md-surface)]">
      <header className="h-[64px] bg-[var(--md-surface-container-low)] border-b border-slate-200/80 px-4 sm:px-6 flex items-center gap-3">
        <Link
          href="/dashboard/fisico-quimico"
          className="p-2 rounded-full hover:bg-slate-100 text-slate-600"
          aria-label="Volver a Físico Químico"
        >
          <ArrowLeft size={18} />
        </Link>
        <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
          <Beaker size={17} />
        </div>
        <div className="min-w-0">
          <h1 className="text-[15px] sm:text-[16px] font-semibold text-slate-800 truncate">
            Análisis de Nibs y Cáscara
          </h1>
          <p className="hidden sm:block text-[10.5px] text-slate-400">Físico Químico · FQ-21 · v10</p>
        </div>
        {view === "lista" && (
          <button
            type="button"
            onClick={startNew}
            className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium shrink-0"
          >
            <Plus size={15} /> Nuevo análisis
          </button>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-4">
        {view === "lista" && (
          <>
            <div className="mb-4">
              <h2 className="text-[20px] font-semibold text-[#1e3a8a]">Registro de descascarilladora</h2>
              <p className="text-[13px] text-slate-500 mt-1">
                Captura independiente para cada análisis y sus mediciones por ventana.
              </p>
            </div>

            {records.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-3">
                <Kpi label="Registros" value={stats.total} />
                <Kpi label="Cáscara en nibs" value={stats.shellCount} />
                <Kpi label="Nibs en cáscara" value={stats.nibCount} />
                <Kpi label="Prom. cáscara" value={formatPercent(stats.shellAverage)} />
                <Kpi label="Prom. nibs en cáscara" value={formatPercent(stats.nibAverage)} />
              </div>
            )}

            {records.length > 0 && (
              <div className="relative mb-3">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar lote, zona o tanque"
                  className={inputCls + " pl-9"}
                  autoComplete="off"
                />
              </div>
            )}

            {!ready ? (
              <div className="py-20 text-center text-[13px] text-slate-400">Cargando…</div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center py-14 px-4 rounded-xl border border-slate-200/90 bg-white">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mb-4">
                  <Beaker size={26} />
                </div>
                <p className="text-[15px] font-medium text-slate-800 mb-1">
                  {records.length ? "No hay coincidencias" : "Sin registros de análisis"}
                </p>
                <p className="text-[13px] text-slate-500 mb-5 text-center max-w-md">
                  {records.length
                    ? "Prueba con otro lote, zona o código de tanque."
                    : "Registra cáscara e impurezas en nibs, nibs en cáscara, o ambos análisis."}
                </p>
                {!records.length && (
                  <button
                    type="button"
                    onClick={startNew}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium"
                  >
                    <Plus size={15} /> Nuevo análisis
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
                <div className="overflow-x-auto max-h-[calc(100vh-230px)]">
                  <table className="w-full min-w-[820px] border-collapse">
                    <thead>
                      <tr>
                        <Th>Fecha</Th>
                        <Th>Lote / zona</Th>
                        <Th className="text-right">Prom. cáscara</Th>
                        <Th className="text-right">Prom. nibs en cáscara</Th>
                        <Th className="text-center">Ventanas</Th>
                        <Th className="text-right">Acciones</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((record) => {
                        const windowCount =
                          (record.shell?.windows.length || 0) + (record.nibs?.windows.length || 0);
                        return (
                          <tr key={record.id} className="hover:bg-blue-50/40">
                            <Td className="tabular-nums text-slate-600">{recordDate(record)}</Td>
                            <Td className="max-w-[360px] truncate font-medium">{recordLot(record)}</Td>
                            <Td className="text-right tabular-nums font-medium">
                              {formatPercent(shellAverage(record.shell))}
                            </Td>
                            <Td className="text-right tabular-nums font-medium">
                              {formatPercent(nibAverage(record.nibs))}
                            </Td>
                            <Td className="text-center tabular-nums">{windowCount}</Td>
                            <Td className="text-right">
                              <div className="inline-flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelected(record);
                                    setView("ver");
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                                  title="Ver detalle"
                                  aria-label="Ver detalle"
                                >
                                  <Eye size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteRecord(record.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500"
                                  title="Eliminar"
                                  aria-label="Eliminar registro"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </Td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="px-3 py-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
                  <span>{filtered.length} registro{filtered.length !== 1 ? "s" : ""}</span>
                  <span>Porcentajes calculados por ventana</span>
                </div>
              </div>
            )}
          </>
        )}

        {view === "nuevo" && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setView("lista")}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-600"
                aria-label="Volver a registros"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <h2 className="text-[18px] font-semibold text-slate-800">Nuevo análisis</h2>
                <p className="text-[12px] text-slate-500">
                  Completa una sección o las dos; cada una conserva sus datos de operación.
                </p>
              </div>
            </div>

            <section className="p-4 sm:p-5 rounded-xl border border-slate-200/90 bg-white">
              <SectionTitle
                title="Cáscara en nibs"
                subtitle="Peso de cáscara e impureza en las muestras tomadas por ventana."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <Field label="Fecha">
                  <input
                    type="date"
                    value={form.shell.date}
                    onChange={(event) => setShellField("date", event.target.value)}
                    className={inputCls}
                  />
                </Field>
                <Field label="Hora">
                  <input
                    type="time"
                    value={form.shell.time}
                    onChange={(event) => setShellField("time", event.target.value)}
                    className={inputCls}
                  />
                </Field>
                <Field label="Lote de grano / zona">
                  <input
                    value={form.shell.lot}
                    onChange={(event) => setShellField("lot", event.target.value)}
                    className={inputCls}
                    placeholder="Lote y procedencia"
                  />
                </Field>
                <Field label="Velocidad de alimentación">
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={form.shell.feedSpeed ?? ""}
                    onChange={(event) => setShellField("feedSpeed", parseInputNumber(event.target.value))}
                    className={inputCls}
                  />
                </Field>
                <Field label="Código de tanque">
                  <input
                    value={form.shell.tankCode}
                    onChange={(event) => setShellField("tankCode", event.target.value)}
                    className={inputCls}
                  />
                </Field>
                <Field label="Temperatura tostado nivel 1 (°C)">
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={form.shell.roastTemp1 ?? ""}
                    onChange={(event) => setShellField("roastTemp1", parseInputNumber(event.target.value))}
                    className={inputCls}
                  />
                </Field>
                <Field label="Temperatura tostado nivel 2 (°C)">
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={form.shell.roastTemp2 ?? ""}
                    onChange={(event) => setShellField("roastTemp2", parseInputNumber(event.target.value))}
                    className={inputCls}
                  />
                </Field>
              </div>

              <div className="mt-5 rounded-lg border border-slate-200 overflow-x-auto">
                <table className="w-full min-w-[920px] border-collapse">
                  <thead>
                    <tr>
                      <Th className="text-center">Ventana</Th>
                      <Th className="text-right">Muestra (g)</Th>
                      <Th className="text-right">Cáscara (g)</Th>
                      <Th className="text-right">Impureza (g)</Th>
                      <Th className="text-right">% Cáscara</Th>
                      <Th className="text-right">% Impureza</Th>
                      <Th className="text-center">Fila</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.shell.windows.map((row, index) => (
                      <tr key={"shell-" + index}>
                        <Td>
                          <MetricInput
                            value={row.windowNo}
                            step="1"
                            min={1}
                            onChange={(value) =>
                              updateShellWindow(index, "windowNo", value == null ? 1 : value)
                            }
                          />
                        </Td>
                        <Td>
                          <MetricInput
                            value={row.sampleWeight}
                            onChange={(value) => updateShellWindow(index, "sampleWeight", value)}
                          />
                        </Td>
                        <Td>
                          <MetricInput
                            value={row.shellWeight}
                            onChange={(value) => updateShellWindow(index, "shellWeight", value)}
                          />
                        </Td>
                        <Td>
                          <MetricInput
                            value={row.impurityWeight}
                            onChange={(value) => updateShellWindow(index, "impurityWeight", value)}
                          />
                        </Td>
                        <Td>
                          <MetricInput
                            value={percent(row.shellWeight, row.sampleWeight)}
                            readOnly
                          />
                        </Td>
                        <Td>
                          <MetricInput
                            value={percent(row.impurityWeight, row.sampleWeight)}
                            readOnly
                          />
                        </Td>
                        <Td className="text-center">
                          <button
                            type="button"
                            disabled={form.shell.windows.length <= 1}
                            onClick={() =>
                              setForm((current) => ({
                                ...current,
                                shell: {
                                  ...current.shell,
                                  windows: current.shell.windows.filter(
                                    (_, rowIndex) => rowIndex !== index
                                  ),
                                },
                              }))
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-30"
                            aria-label="Quitar ventana"
                            title="Quitar ventana"
                          >
                            <X size={14} />
                          </button>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-2 flex justify-between items-center gap-3">
                <p className="text-[11px] text-slate-500">
                  Porcentaje = peso del componente ÷ peso de muestra × 100.
                </p>
                <button
                  type="button"
                  onClick={addShellWindow}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-blue-200 text-blue-700 text-[12px] font-medium hover:bg-blue-50 shrink-0"
                >
                  <Plus size={13} /> Agregar ventana
                </button>
              </div>
            </section>

            <section className="p-4 sm:p-5 rounded-xl border border-slate-200/90 bg-white">
              <SectionTitle
                title="Nibs en cáscara"
                subtitle="Peso de nibs dentro de la cáscara y de nibs pegados a ella."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <Field label="Fecha">
                  <input
                    type="date"
                    value={form.nibs.date}
                    onChange={(event) => setNibField("date", event.target.value)}
                    className={inputCls}
                  />
                </Field>
                <Field label="Hora">
                  <input
                    type="time"
                    value={form.nibs.time}
                    onChange={(event) => setNibField("time", event.target.value)}
                    className={inputCls}
                  />
                </Field>
                <Field label="Lote de grano / zona">
                  <input
                    value={form.nibs.lot}
                    onChange={(event) => setNibField("lot", event.target.value)}
                    className={inputCls}
                    placeholder="Lote y procedencia"
                  />
                </Field>
                <Field label="Velocidad de alimentación">
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={form.nibs.feedSpeed ?? ""}
                    onChange={(event) => setNibField("feedSpeed", parseInputNumber(event.target.value))}
                    className={inputCls}
                  />
                </Field>
                <Field label="Código de tanque">
                  <input
                    value={form.nibs.tankCode}
                    onChange={(event) => setNibField("tankCode", event.target.value)}
                    className={inputCls}
                  />
                </Field>
              </div>

              <div className="mt-5 rounded-lg border border-slate-200 overflow-x-auto">
                <table className="w-full min-w-[920px] border-collapse">
                  <thead>
                    <tr>
                      <Th className="text-center">Ventana</Th>
                      <Th className="text-right">Muestra (g)</Th>
                      <Th className="text-right">Nibs en cáscara (g)</Th>
                      <Th className="text-right">Nibs pegados (g)</Th>
                      <Th className="text-right">% Nibs en cáscara</Th>
                      <Th className="text-right">% Nibs pegados</Th>
                      <Th className="text-center">Fila</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.nibs.windows.map((row, index) => (
                      <tr key={"nibs-" + index}>
                        <Td>
                          <MetricInput
                            value={row.windowNo}
                            step="1"
                            min={1}
                            onChange={(value) =>
                              updateNibWindow(index, "windowNo", value == null ? 1 : value)
                            }
                          />
                        </Td>
                        <Td>
                          <MetricInput
                            value={row.sampleWeight}
                            onChange={(value) => updateNibWindow(index, "sampleWeight", value)}
                          />
                        </Td>
                        <Td>
                          <MetricInput
                            value={row.nibWeight}
                            onChange={(value) => updateNibWindow(index, "nibWeight", value)}
                          />
                        </Td>
                        <Td>
                          <MetricInput
                            value={row.stuckNibWeight}
                            onChange={(value) => updateNibWindow(index, "stuckNibWeight", value)}
                          />
                        </Td>
                        <Td>
                          <MetricInput value={percent(row.nibWeight, row.sampleWeight)} readOnly />
                        </Td>
                        <Td>
                          <MetricInput value={percent(row.stuckNibWeight, row.sampleWeight)} readOnly />
                        </Td>
                        <Td className="text-center">
                          <button
                            type="button"
                            disabled={form.nibs.windows.length <= 1}
                            onClick={() =>
                              setForm((current) => ({
                                ...current,
                                nibs: {
                                  ...current.nibs,
                                  windows: current.nibs.windows.filter(
                                    (_, rowIndex) => rowIndex !== index
                                  ),
                                },
                              }))
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-30"
                            aria-label="Quitar ventana"
                            title="Quitar ventana"
                          >
                            <X size={14} />
                          </button>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-2 flex justify-between items-center gap-3">
                <p className="text-[11px] text-slate-500">
                  Cada sección conserva su fecha, lote y tanque.
                </p>
                <button
                  type="button"
                  onClick={addNibWindow}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-blue-200 text-blue-700 text-[12px] font-medium hover:bg-blue-50 shrink-0"
                >
                  <Plus size={13} /> Agregar ventana
                </button>
              </div>
            </section>

            {saveError && (
              <p className="text-[13px] text-red-600 px-1" role="alert">
                {saveError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium"
              >
                <Save size={15} /> Guardar análisis
              </button>
              <button
                type="button"
                onClick={() => setView("lista")}
                className="h-10 px-4 rounded-full border border-slate-200 bg-white text-[13px]"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {view === "ver" && selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setView("lista")}
                className="p-2 rounded-full hover:bg-slate-100"
                aria-label="Volver a registros"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <h2 className="text-[18px] font-semibold text-slate-800">{recordLot(selected)}</h2>
                <p className="text-[12px] text-slate-500">{recordDate(selected)}</p>
              </div>
              <button
                type="button"
                onClick={() => deleteRecord(selected.id)}
                className="ml-auto inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-red-200 text-red-600 text-[12px] hover:bg-red-50"
              >
                <Trash2 size={14} /> Eliminar
              </button>
            </div>

            {selected.shell && (
              <section className="p-4 rounded-xl border border-slate-200/90 bg-white">
                <SectionTitle title="Cáscara en nibs" subtitle="Cáscara e impurezas por ventana." />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-[12px]">
                  <div><span className="text-slate-500">Fecha / hora</span><br />{formatDate(selected.shell.date)} {selected.shell.time}</div>
                  <div><span className="text-slate-500">Lote / zona</span><br />{selected.shell.lot || "—"}</div>
                  <div><span className="text-slate-500">Velocidad</span><br />{selected.shell.feedSpeed ?? "—"}</div>
                  <div><span className="text-slate-500">Código de tanque</span><br />{selected.shell.tankCode || "—"}</div>
                  <div><span className="text-slate-500">Tostado nivel 1</span><br />{selected.shell.roastTemp1 == null ? "—" : selected.shell.roastTemp1 + " °C"}</div>
                  <div><span className="text-slate-500">Tostado nivel 2</span><br />{selected.shell.roastTemp2 == null ? "—" : selected.shell.roastTemp2 + " °C"}</div>
                  <div><span className="text-slate-500">Promedio cáscara</span><br />{formatPercent(shellAverage(selected.shell))}</div>
                  <div><span className="text-slate-500">Promedio impureza</span><br />{formatPercent(average(selected.shell.windows.map((row) => percent(row.impurityWeight, row.sampleWeight))))}</div>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full min-w-[760px]">
                    <thead><tr><Th>Ventana</Th><Th className="text-right">Muestra (g)</Th><Th className="text-right">Cáscara (g)</Th><Th className="text-right">Impureza (g)</Th><Th className="text-right">% Cáscara</Th><Th className="text-right">% Impureza</Th></tr></thead>
                    <tbody>{selected.shell.windows.map((row, index) => <tr key={"detail-shell-" + index}><Td>{row.windowNo}</Td><Td className="text-right tabular-nums">{formatWeight(row.sampleWeight)}</Td><Td className="text-right tabular-nums">{formatWeight(row.shellWeight)}</Td><Td className="text-right tabular-nums">{formatWeight(row.impurityWeight)}</Td><Td className="text-right tabular-nums">{formatPercent(percent(row.shellWeight, row.sampleWeight))}</Td><Td className="text-right tabular-nums">{formatPercent(percent(row.impurityWeight, row.sampleWeight))}</Td></tr>)}</tbody>
                  </table>
                </div>
              </section>
            )}

            {selected.nibs && (
              <section className="p-4 rounded-xl border border-slate-200/90 bg-white">
                <SectionTitle title="Nibs en cáscara" subtitle="Nibs dentro y pegados a la cáscara por ventana." />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-[12px]">
                  <div><span className="text-slate-500">Fecha / hora</span><br />{formatDate(selected.nibs.date)} {selected.nibs.time}</div>
                  <div><span className="text-slate-500">Lote / zona</span><br />{selected.nibs.lot || "—"}</div>
                  <div><span className="text-slate-500">Velocidad</span><br />{selected.nibs.feedSpeed ?? "—"}</div>
                  <div><span className="text-slate-500">Código de tanque</span><br />{selected.nibs.tankCode || "—"}</div>
                  <div><span className="text-slate-500">Promedio nibs en cáscara</span><br />{formatPercent(nibAverage(selected.nibs))}</div>
                  <div><span className="text-slate-500">Promedio nibs pegados</span><br />{formatPercent(average(selected.nibs.windows.map((row) => percent(row.stuckNibWeight, row.sampleWeight))))}</div>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full min-w-[760px]">
                    <thead><tr><Th>Ventana</Th><Th className="text-right">Muestra (g)</Th><Th className="text-right">Nibs en cáscara (g)</Th><Th className="text-right">Nibs pegados (g)</Th><Th className="text-right">% Nibs en cáscara</Th><Th className="text-right">% Nibs pegados</Th></tr></thead>
                    <tbody>{selected.nibs.windows.map((row, index) => <tr key={"detail-nibs-" + index}><Td>{row.windowNo}</Td><Td className="text-right tabular-nums">{formatWeight(row.sampleWeight)}</Td><Td className="text-right tabular-nums">{formatWeight(row.nibWeight)}</Td><Td className="text-right tabular-nums">{formatWeight(row.stuckNibWeight)}</Td><Td className="text-right tabular-nums">{formatPercent(percent(row.nibWeight, row.sampleWeight))}</Td><Td className="text-right tabular-nums">{formatPercent(percent(row.stuckNibWeight, row.sampleWeight))}</Td></tr>)}</tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
    </DashboardShell>
  );
}
