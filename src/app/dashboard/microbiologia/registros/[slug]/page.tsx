"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  CheckCircle2,
  XCircle,
  Save,
  Microscope,
  BarChart3,
  Pencil,
  X,
  Clock,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import { getMicroModule } from "@/lib/micro-modules";
import type { MicroRow, AssayValue, Turno } from "@/lib/micro-types";
import {
  assayFromInput,
  assayToDisplay,
  emptyAssay,
  makeId,
} from "@/lib/micro-types";
import MicroLoteChart from "@/components/MicroLoteChart";
import { seedForSlug } from "@/lib/micro-seed";

type Vista = "lista" | "editar";
type LoteStatus = "Pendiente" | "En proceso" | "Liberado parcial" | "Liberado";

function loadRows(key: string): MicroRow[] {
  const raw = safeGetJSON<unknown>(key, []);
  if (!Array.isArray(raw)) return [];
  const out: MicroRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const av = (v: unknown): AssayValue => {
      if (v && typeof v === "object" && "kind" in (v as object)) return v as AssayValue;
      if (typeof v === "number") return { kind: "number", value: v };
      if (typeof v === "string") return assayFromInput(v);
      return emptyAssay();
    };
    out.push({
      id: String(r.id || makeId()),
      fechaAnalisis: String(r.fechaAnalisis || ""),
      fechaProduccion: String(r.fechaProduccion || ""),
      turno: (r.turno === "I" || r.turno === "II" || r.turno === "I-II" ? r.turno : "") as Turno,
      parrilla: String(r.parrilla || ""),
      lote: String(r.lote || ""),
      rtaw: av(r.rtaw),
      mohos: av(r.mohos),
      cTotales: av(r.cTotales),
      eColi: av(r.eColi),
      enterobacterias: av(r.enterobacterias),
      levaduras: av(r.levaduras),
      sAureus: av(r.sAureus),
      analista: String(r.analista || ""),
      liberado: Boolean(r.liberado),
      liberadoPor: String(r.liberadoPor || ""),
      fechaLiberacion: String(r.fechaLiberacion || ""),
      observaciones: String(r.observaciones || ""),
      createdAt: String(r.createdAt || new Date().toISOString()),
    });
  }
  return out;
}

function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}.${m}.${y.slice(2)}` : iso;
}

function rowHasData(r: MicroRow): boolean {
  return (
    (r.rtaw && r.rtaw.kind !== "empty") ||
    (r.mohos && r.mohos.kind !== "empty") ||
    r.liberado ||
    !!String(r.fechaAnalisis || "").trim()
  );
}

function computeStatus(items: MicroRow[], expected: number): LoteStatus {
  const withData = items.filter(rowHasData);
  if (withData.length === 0) return "Pendiente";
  const allFilled = withData.length >= expected && expected > 0;
  const allLib = withData.every((r) => r.liberado);
  if (allFilled && allLib) return "Liberado";
  if (withData.some((r) => r.liberado) && !allLib) return "Liberado parcial";
  if (allLib && withData.length < expected) return "Liberado parcial";
  return "En proceso";
}

function statusStyle(s: LoteStatus): { bg: string; fg: string; label: string } {
  switch (s) {
    case "Liberado":
      return { bg: "#d1fae5", fg: "#065f46", label: "Liberado" };
    case "Liberado parcial":
      return { bg: "#fef3c7", fg: "#92400e", label: "Liberado parcial" };
    case "En proceso":
      return { bg: "#dbeafe", fg: "#1e40af", label: "En proceso" };
    default:
      return { bg: "#f3f4f6", fg: "#4b5563", label: "Pendiente" };
  }
}

function buildAnalysis(items: MicroRow[], expected: number): string {
  const withData = items.filter(rowHasData);
  if (!withData.length) {
    return "Sin resultados. Puede cargar parrillas en distintos días; no es obligatorio completar el lote de una sola vez.";
  }
  const fechas = [...new Set(withData.map((r) => r.fechaAnalisis).filter(Boolean))].sort();
  const parts: string[] = [];
  if (fechas.length > 1) {
    parts.push(`Análisis en ${fechas.length} días (${fechas.map(fmtDate).join(", ")}): el lote se completó de forma gradual.`);
  } else if (fechas.length === 1) {
    parts.push(`Fecha de análisis: ${fmtDate(fechas[0])}.`);
  }
  const rtaw = withData.map((r) => (r.rtaw.kind === "number" ? r.rtaw.value : r.rtaw.kind === "lt" ? 0 : null)).filter((v): v is number => v != null);
  const mohos = withData.map((r) => (r.mohos.kind === "number" ? r.mohos.value : r.mohos.kind === "lt" ? 0 : null)).filter((v): v is number => v != null);
  if (rtaw.length) {
    const min = Math.min(...rtaw);
    const max = Math.max(...rtaw);
    parts.push(`RTAW: ${min === max ? min : `${min}–${max}`} UFC/g (${rtaw.length} parrillas).`);
  }
  if (mohos.length) {
    const min = Math.min(...mohos);
    const max = Math.max(...mohos);
    parts.push(`Mohos: ${min === max ? min : `${min}–${max}`} UFC/g.`);
  }
  const keys = ["cTotales", "eColi", "enterobacterias", "levaduras", "sAureus"] as const;
  let ok = true;
  for (const r of withData) {
    for (const k of keys) {
      const a = r[k];
      if (a.kind === "number" && (a.value ?? 0) >= 10) ok = false;
      if (a.kind === "npc") ok = false;
    }
  }
  parts.push(ok ? "Patógenos dentro de límite (<10)." : "Revisar valores de patógenos ≥10 o NPC.");
  const pend = Math.max(0, expected - withData.length);
  if (pend > 0) parts.push(`Pendientes: ${pend} parrilla${pend === 1 ? "" : "s"} sin dato.`);
  else if (withData.every((r) => r.liberado)) parts.push("Lote completo y liberado.");
  else parts.push("Todas las parrillas tienen dato; faltan liberaciones.");
  return parts.join(" ");
}

interface FormRow {
  parrilla: string;
  fechaAnalisis: string;
  fechaProduccion: string;
  turno: Turno;
  rtaw: string;
  mohos: string;
  cTotales: string;
  eColi: string;
  enterobacterias: string;
  levaduras: string;
  sAureus: string;
  analista: string;
  liberado: boolean;
  liberadoPor: string;
  fechaLiberacion: string;
}

function emptyFormRows(parrillas: string[]): FormRow[] {
  const today = new Date().toISOString().slice(0, 10);
  return parrillas.map((p) => ({
    parrilla: p,
    fechaAnalisis: today,
    fechaProduccion: "",
    turno: "I",
    rtaw: "",
    mohos: "",
    cTotales: "<10",
    eColi: "<10",
    enterobacterias: "<10",
    levaduras: "<10",
    sAureus: "<10",
    analista: "ZORKA",
    liberado: false,
    liberadoPor: "",
    fechaLiberacion: "",
  }));
}

export default function MicroRegistroSlugPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const mod = getMicroModule(slug);

  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [vista, setVista] = useState<Vista>("lista");
  const [q, setQ] = useState("");
  const [toast, setToast] = useState("");
  const [chartLote, setChartLote] = useState<string | null>(null);
  const [editLote, setEditLote] = useState("");
  const [fLote, setFLote] = useState("");
  const [fObs, setFObs] = useState("");
  const [fRows, setFRows] = useState<FormRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const storageKey = mod?.storageKey ?? "";
  const expected = mod?.parrillasDefault?.length ?? 8;
  const hasChart = (mod?.chartSeries?.length ?? 0) > 0;
  const unitLabel = mod?.kind === "prensa" ? "Big bag" : "Parrilla";

  useEffect(() => {
    if (!storageKey) return;
    let data = loadRows(storageKey);
    if (data.length === 0) {
      const seed = seedForSlug(slug);
      if (seed?.length) {
        data = seed;
        safeSetJSON(storageKey, data);
      }
    }
    setRows(data);
    setReady(true);
  }, [storageKey, slug]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const persist = useCallback(
    (next: MicroRow[]) => {
      const res = safeSetJSON(storageKey, next);
      if (!res.ok) {
        showToast(res.error || "No se pudo guardar");
        return false;
      }
      setRows(next);
      return true;
    },
    [storageKey]
  );

  const lotes = useMemo(() => {
    const map = new Map<string, MicroRow[]>();
    for (const r of rows) {
      const k = r.lote || "(sin lote)";
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(r);
    }
    const list = Array.from(map.entries()).map(([lote, items]) => {
      const sorted = [...items].sort((a, b) => a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true }));
      const withData = sorted.filter(rowHasData);
      const fechas = sorted.map((x) => x.fechaAnalisis).filter(Boolean).sort();
      const status = computeStatus(sorted, expected);
      const multiDay = new Set(withData.map((r) => r.fechaAnalisis).filter(Boolean)).size > 1;
      return { lote, items: sorted, withData: withData.length, liberados: sorted.filter((x) => x.liberado).length, fecha: fechas[fechas.length - 1] || "", status, multiDay };
    });
    list.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.lote.localeCompare(a.lote));
    return list;
  }, [rows, expected]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return lotes;
    return lotes.filter((L) => L.lote.toLowerCase().includes(t) || L.items.some((r) => r.parrilla.toLowerCase().includes(t) || r.analista.toLowerCase().includes(t)));
  }, [lotes, q]);

  const openNew = () => {
    setEditLote("");
    setFLote("");
    setFObs("");
    setFRows(emptyFormRows(mod?.parrillasDefault ?? ["N-1", "N-2", "N-3", "N-4", "N-5", "N-6", "N-7", "N-8"]));
    setSaveError("");
    setVista("editar");
  };

  const openEdit = (lote: string) => {
    const items = rows.filter((r) => r.lote === lote);
    const sorted = [...items].sort((a, b) => a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true }));
    const defaults = mod?.parrillasDefault ?? [];
    const byP = new Map(sorted.map((r) => [r.parrilla, r]));
    const formRows: FormRow[] = (defaults.length ? defaults : sorted.map((r) => r.parrilla)).map((p) => {
      const r = byP.get(p);
      return {
        parrilla: p,
        fechaAnalisis: r?.fechaAnalisis?.slice(0, 10) || "",
        fechaProduccion: r?.fechaProduccion?.slice(0, 10) || "",
        turno: (r?.turno as Turno) || "I",
        rtaw: r ? assayToDisplay(r.rtaw).replace("—", "") : "",
        mohos: r ? assayToDisplay(r.mohos).replace("—", "") : "",
        cTotales: r ? assayToDisplay(r.cTotales).replace("—", "") : "<10",
        eColi: r ? assayToDisplay(r.eColi).replace("—", "") : "<10",
        enterobacterias: r ? assayToDisplay(r.enterobacterias).replace("—", "") : "<10",
        levaduras: r ? assayToDisplay(r.levaduras).replace("—", "") : "<10",
        sAureus: r ? assayToDisplay(r.sAureus).replace("—", "") : "<10",
        analista: r?.analista || "ZORKA",
        liberado: !!r?.liberado,
        liberadoPor: r?.liberadoPor || "NEREYDA",
        fechaLiberacion: r?.fechaLiberacion?.slice(0, 10) || "",
      };
    });
    setEditLote(lote);
    setFLote(lote);
    setFObs(sorted.find((r) => r.observaciones)?.observaciones || "");
    setFRows(formRows);
    setSaveError("");
    setVista("editar");
  };

  const handleSave = () => {
    if (!fLote.trim()) { setSaveError("Indique el número de lote."); return; }
    setSaving(true);
    setSaveError("");
    const now = new Date().toISOString();
    const existing = new Map(rows.filter((r) => r.lote === (editLote || fLote.trim())).map((r) => [r.parrilla, r]));
    const newRows: MicroRow[] = fRows.map((fr) => {
      const prev = existing.get(fr.parrilla);
      const hasAny = !!fr.rtaw.trim() || !!fr.mohos.trim() || !!fr.fechaAnalisis.trim() || (fr.cTotales.trim() && fr.cTotales.trim() !== "<10");
      if (!hasAny && !prev) {
        return { id: makeId(), fechaAnalisis: "", fechaProduccion: "", turno: "" as Turno, parrilla: fr.parrilla, lote: fLote.trim(), rtaw: emptyAssay(), mohos: emptyAssay(), cTotales: emptyAssay(), eColi: emptyAssay(), enterobacterias: emptyAssay(), levaduras: emptyAssay(), sAureus: emptyAssay(), analista: "", liberado: false, liberadoPor: "", fechaLiberacion: "", observaciones: fObs, createdAt: now };
      }
      return {
        id: prev?.id || makeId(),
        fechaAnalisis: fr.fechaAnalisis || prev?.fechaAnalisis || "",
        fechaProduccion: fr.fechaProduccion || prev?.fechaProduccion || "",
        turno: fr.turno || prev?.turno || "",
        parrilla: fr.parrilla,
        lote: fLote.trim(),
        rtaw: assayFromInput(fr.rtaw),
        mohos: assayFromInput(fr.mohos),
        cTotales: assayFromInput(fr.cTotales),
        eColi: assayFromInput(fr.eColi),
        enterobacterias: assayFromInput(fr.enterobacterias),
        levaduras: assayFromInput(fr.levaduras),
        sAureus: assayFromInput(fr.sAureus),
        analista: fr.analista || prev?.analista || "",
        liberado: fr.liberado,
        liberadoPor: fr.liberado ? fr.liberadoPor || "NEREYDA" : "",
        fechaLiberacion: fr.liberado ? fr.fechaLiberacion || now.slice(0, 10) : "",
        observaciones: fObs,
        createdAt: prev?.createdAt || now,
      };
    });
    const others = rows.filter((r) => r.lote !== (editLote || fLote.trim()));
    if (persist([...others, ...newRows])) {
      showToast(editLote ? "Lote actualizado" : "Lote registrado");
      setVista("lista");
    }
    setSaving(false);
  };

  const deleteLote = (lote: string) => {
    if (!confirm(`¿Eliminar todo el lote ${lote}?`)) return;
    if (persist(rows.filter((r) => r.lote !== lote))) showToast("Lote eliminado");
  };

  const patchForm = (idx: number, patch: Partial<FormRow>) => {
    setFRows((prev) => { const next = [...prev]; next[idx] = { ...next[idx], ...patch }; return next; });
  };

  if (!mod) {
    return (
      <DashboardShell>
        <div className="p-8 text-center">
          <p className="text-[15px]" style={{ color: "var(--md-on-surface-variant)" }}>Módulo no encontrado.</p>
          <Link href="/dashboard/microbiologia/registros" className="text-[var(--md-primary)] mt-3 inline-block">Volver a registros</Link>
        </div>
      </DashboardShell>
    );
  }

  if (!ready) {
    return (
      <DashboardShell>
        <div className="flex items-center justify-center min-h-[40vh]">
          <p className="text-[14px]" style={{ color: "var(--md-on-surface-variant)" }}>Cargando…</p>
        </div>
      </DashboardShell>
    );
  }

  const chartItems = chartLote ? rows.filter((r) => r.lote === chartLote && rowHasData(r)) : [];

  return (
    <DashboardShell>
      <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
        <header className="sticky top-0 z-20 h-[64px] flex items-center gap-3 px-4 sm:px-6 border-b" style={{ background: "var(--md-surface-container-low)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
          <Link href="/dashboard/microbiologia/registros" className="p-2 rounded-full hover:bg-[var(--md-surface-container)]" aria-label="Volver"><ArrowLeft size={18} /></Link>
          <Microscope size={18} className="text-[var(--md-primary)] shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>{mod.title}</h1>
            <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>{mod.short} · un cuadro = un lote · fechas por {unitLabel.toLowerCase()}</p>
          </div>
          {vista === "lista" && (
            <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-medium shrink-0" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>
              <Plus size={16} /><span className="hidden sm:inline">Nuevo lote</span>
            </button>
          )}
        </header>

        <main className="max-w-[1400px] mx-auto px-3 sm:px-5 py-5">
          {vista === "lista" && (
            <>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <div className="relative flex-1 min-w-[200px] max-w-md">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--md-on-surface-variant)" }} />
                  <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar lote, parrilla, analista…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px] outline-none focus:ring-2 focus:ring-[var(--md-primary)]/20" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", color: "var(--md-on-surface)" }} />
                </div>
                <p className="text-[12px] flex items-center gap-1" style={{ color: "var(--md-on-surface-variant)" }}><Clock size={13} /> Un lote puede completarse en varios días</p>
              </div>

              {filtered.length === 0 ? (
                <div className="rounded-2xl border p-10 text-center" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" }}>
                  <Microscope size={32} className="mx-auto mb-3" style={{ color: "var(--md-outline-variant)" }} />
                  <p className="text-[15px] font-medium" style={{ color: "var(--md-on-surface)" }}>{q ? "Sin resultados" : "Sin lotes registrados"}</p>
                  {!q && (
                    <button type="button" onClick={openNew} className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-[13px] font-medium" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>
                      <Plus size={16} /> Nuevo lote
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {filtered.map((L) => {
                    const st = statusStyle(L.status);
                    return (
                      <div key={L.lote} className="flex gap-2 items-start">
                        <div className="flex-1 min-w-0 rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" }}>
                          <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 border-b" style={{ background: "var(--md-surface-container-low)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
                            <span className="text-[13px] font-bold tracking-wide" style={{ color: "var(--md-primary)" }}>LOTE {L.lote}</span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ background: st.bg, color: st.fg }}>{st.label}</span>
                            <span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>{L.withData}/{expected} con dato · {L.liberados} liberadas</span>
                            {L.multiDay && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: "var(--md-tertiary-container)", color: "var(--md-on-tertiary-container)" }}>
                                <Clock size={11} /> Multi-día
                              </span>
                            )}
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-[11.5px] border-collapse">
                              <thead>
                                <tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-left font-semibold whitespace-nowrap">FECHA<br />ANÁLISIS</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-left font-semibold whitespace-nowrap">FECHA<br />PRODUCCIÓN</th>
                                  <th className="border border-slate-200/80 px-1 py-1.5 text-center font-semibold">TURNO</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-center font-semibold whitespace-nowrap">#<br />{unitLabel.toUpperCase()}</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-right font-semibold">RTAW</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-right font-semibold">MOHOS</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-right font-semibold">C.TOT</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-right font-semibold">E.COLI</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-right font-semibold">ENT.</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-right font-semibold">LEV.</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-right font-semibold">S.AUR.</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-left font-semibold">ANALISTA</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-left font-semibold">LIBERADO</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-left font-semibold">LIB. POR</th>
                                  <th className="border border-slate-200/80 px-1.5 py-1.5 text-left font-semibold whitespace-nowrap">F. LIBERAC.</th>
                                </tr>
                              </thead>
                              <tbody>
                                {L.items.map((r) => {
                                  const empty = !rowHasData(r);
                                  return (
                                    <tr key={r.id} style={empty ? { color: "var(--md-on-surface-variant)", background: "var(--md-surface-container-low)" } : { color: "var(--md-on-surface)" }}>
                                      <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaAnalisis) || "—"}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaProduccion) || "—"}</td>
                                      <td className="border border-slate-200/80 px-1 py-1 text-center">{r.turno || "—"}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 text-center font-semibold">{r.parrilla || "—"}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.rtaw)}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.mohos)}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.cTotales)}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.eColi)}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.enterobacterias)}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.levaduras)}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.sAureus)}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1">{r.analista || "—"}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1">
                                        {empty ? "—" : r.liberado ? (
                                          <span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium"><CheckCircle2 size={11} /> LIBERADO</span>
                                        ) : (
                                          <span className="inline-flex items-center gap-0.5 text-amber-700"><XCircle size={11} /> PEND.</span>
                                        )}
                                      </td>
                                      <td className="border border-slate-200/80 px-1.5 py-1">{r.liberadoPor || "—"}</td>
                                      <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaLiberacion) || "—"}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0 pt-8">
                          {hasChart && (
                            <button type="button" onClick={() => setChartLote(L.lote)} className="w-10 h-10 rounded-xl border flex items-center justify-center transition-colors hover:bg-[var(--md-primary-container)]" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 60%, transparent)", boxShadow: "var(--md-elevation-1)" }} title="Gráfico y análisis" aria-label="Gráfico">
                              <BarChart3 size={18} style={{ color: "var(--md-on-surface)" }} />
                            </button>
                          )}
                          <button type="button" onClick={() => openEdit(L.lote)} className="w-10 h-10 rounded-xl border flex items-center justify-center transition-colors hover:bg-[var(--md-primary-container)]" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 60%, transparent)", boxShadow: "var(--md-elevation-1)" }} title="Actualizar / completar" aria-label="Editar">
                            <Pencil size={16} style={{ color: "var(--md-on-surface)" }} />
                          </button>
                          <button type="button" onClick={() => deleteLote(L.lote)} className="w-10 h-10 rounded-xl border flex items-center justify-center transition-colors hover:bg-[var(--md-error-container)]" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 60%, transparent)", boxShadow: "var(--md-elevation-1)" }} title="Eliminar lote" aria-label="Eliminar">
                            <Trash2 size={15} style={{ color: "var(--md-error)" }} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {vista === "editar" && (
            <div className="rounded-2xl border p-4 sm:p-5" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" }}>
              <div className="flex items-center justify-between gap-3 mb-2">
                <h2 className="text-[16px] font-semibold" style={{ color: "var(--md-on-surface)" }}>{editLote ? `Actualizar lote ${editLote}` : "Nuevo lote"}</h2>
                <button type="button" onClick={() => setVista("lista")} className="text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>Cancelar</button>
              </div>
              <p className="text-[13px] mb-4" style={{ color: "var(--md-on-surface-variant)" }}>Cada {unitLabel.toLowerCase()} tiene su propia fecha de análisis, producción y turno. Puede dejar filas vacías y completarlas otro día.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 max-w-xl">
                <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Número de lote *</span>
                  <input value={fLote} onChange={(e) => setFLote(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ background: "var(--md-surface-container-lowest)", borderColor: "var(--md-outline-variant)", color: "var(--md-on-surface)" }} placeholder="Ej. 3260109" /></label>
                <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Observaciones del lote</span>
                  <input value={fObs} onChange={(e) => setFObs(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ background: "var(--md-surface-container-lowest)", borderColor: "var(--md-outline-variant)", color: "var(--md-on-surface)" }} /></label>
              </div>
              <div className="overflow-x-auto mb-4 rounded-xl border" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
                <table className="w-full text-[12px]">
                  <thead>
                    <tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}>
                      <th className="px-2 py-2 text-left font-medium sticky left-0" style={{ background: "var(--md-surface-container)" }}>{unitLabel}</th>
                      <th className="px-1.5 py-2 text-left font-medium">F. análisis</th>
                      <th className="px-1.5 py-2 text-left font-medium">F. producción</th>
                      <th className="px-1.5 py-2 text-left font-medium">Turno</th>
                      <th className="px-1.5 py-2 text-left font-medium">RTAW</th>
                      <th className="px-1.5 py-2 text-left font-medium">Mohos</th>
                      <th className="px-1.5 py-2 text-left font-medium">C.tot</th>
                      <th className="px-1.5 py-2 text-left font-medium">E.coli</th>
                      <th className="px-1.5 py-2 text-left font-medium">Entero.</th>
                      <th className="px-1.5 py-2 text-left font-medium">Levad.</th>
                      <th className="px-1.5 py-2 text-left font-medium">S.aur.</th>
                      <th className="px-1.5 py-2 text-left font-medium">Analista</th>
                      <th className="px-1.5 py-2 text-center font-medium">Lib.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fRows.map((fr, idx) => (
                      <tr key={fr.parrilla} className="border-t" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)" }}>
                        <td className="px-2 py-1 font-semibold sticky left-0" style={{ background: "var(--md-surface-container-lowest)" }}>{fr.parrilla}</td>
                        <td className="px-1 py-1"><input type="date" value={fr.fechaAnalisis} onChange={(e) => patchForm(idx, { fechaAnalisis: e.target.value })} className="w-[128px] h-8 px-1 rounded-lg border text-[12px]" style={{ borderColor: "var(--md-outline-variant)" }} /></td>
                        <td className="px-1 py-1"><input type="date" value={fr.fechaProduccion} onChange={(e) => patchForm(idx, { fechaProduccion: e.target.value })} className="w-[128px] h-8 px-1 rounded-lg border text-[12px]" style={{ borderColor: "var(--md-outline-variant)" }} /></td>
                        <td className="px-1 py-1">
                          <select value={fr.turno} onChange={(e) => patchForm(idx, { turno: e.target.value as Turno })} className="h-8 px-1 rounded-lg border text-[12px]" style={{ borderColor: "var(--md-outline-variant)" }}>
                            <option value="I">I</option><option value="II">II</option><option value="I-II">I-II</option>
                          </select>
                        </td>
                        {(["rtaw", "mohos", "cTotales", "eColi", "enterobacterias", "levaduras", "sAureus"] as const).map((k) => (
                          <td key={k} className="px-1 py-1">
                            <input value={fr[k]} onChange={(e) => patchForm(idx, { [k]: e.target.value })} className="w-[64px] h-8 px-1.5 rounded-lg border text-[12px]" style={{ borderColor: "var(--md-outline-variant)" }} placeholder="—" />
                          </td>
                        ))}
                        <td className="px-1 py-1"><input value={fr.analista} onChange={(e) => patchForm(idx, { analista: e.target.value })} className="w-[80px] h-8 px-1.5 rounded-lg border text-[12px]" style={{ borderColor: "var(--md-outline-variant)" }} /></td>
                        <td className="px-1 py-1 text-center">
                          <input type="checkbox" checked={fr.liberado} onChange={(e) => patchForm(idx, { liberado: e.target.checked, liberadoPor: e.target.checked ? fr.liberadoPor || "NEREYDA" : "", fechaLiberacion: e.target.checked ? fr.fechaLiberacion || new Date().toISOString().slice(0, 10) : "" })} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {saveError && <p className="text-[13px] mb-3" style={{ color: "var(--md-error)" }}>{saveError}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-[13.5px] font-medium disabled:opacity-60" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>
                  <Save size={16} /> {saving ? "Guardando…" : "Guardar lote"}
                </button>
                <button type="button" onClick={() => setVista("lista")} className="h-10 px-4 rounded-full text-[13.5px]" style={{ color: "var(--md-on-surface-variant)" }}>Cancelar</button>
              </div>
            </div>
          )}
        </main>

        {chartLote && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45" onClick={() => setChartLote(null)}>
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-xl" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)" }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b sticky top-0" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
                <div>
                  <h3 className="text-[15px] font-semibold" style={{ color: "var(--md-on-surface)" }}>Lote {chartLote}</h3>
                  <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Gráfico RTAW / Mohos · análisis del lote</p>
                </div>
                <button type="button" onClick={() => setChartLote(null)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)]" aria-label="Cerrar"><X size={18} /></button>
              </div>
              <div className="p-4 space-y-4">
                <MicroLoteChart lote={chartLote} rows={chartItems} height={240} />
                <div className="rounded-xl border px-4 py-3 text-[13.5px] leading-relaxed" style={{ borderColor: "var(--md-tertiary-container)", background: "var(--md-tertiary-container)", color: "var(--md-on-tertiary-container)" }}>
                  <p className="font-medium mb-1 text-[12px] uppercase tracking-wide opacity-70">Análisis del lote</p>
                  <p>{buildAnalysis(rows.filter((r) => r.lote === chartLote), expected)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium shadow-lg" style={{ background: "var(--md-on-surface)", color: "var(--md-surface)" }}>{toast}</div>
        )}
      </div>
    </DashboardShell>
  );
}
