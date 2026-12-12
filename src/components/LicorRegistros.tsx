"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  Save,
  Beaker,
  X,
  Pencil,
  BarChart3,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import type { MicroRow, Turno } from "@/lib/micro-types";
import {
  assayFromInput,
  assayToDisplay,
  emptyAssay,
  makeId,
} from "@/lib/micro-types";
import MicroLoteChart from "@/components/MicroLoteChart";

const STORAGE_KEY = "romex_micro_licor";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

type TimeRange = "all" | "month" | "15d" | "7d";

function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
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

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function seedRows(): MicroRow[] {
  const lib = {
    fechaProduccion: "",
    parrilla: "",
    rtaw: emptyAssay(),
    mohos: emptyAssay(),
    cTotales: { kind: "lt" as const, value: 10 },
    eColi: { kind: "lt" as const, value: 10 },
    enterobacterias: { kind: "lt" as const, value: 10 },
    levaduras: { kind: "lt" as const, value: 10 },
    sAureus: { kind: "lt" as const, value: 10 },
    analista: "ZORKA",
    liberado: true,
    liberadoPor: "NEREYDA",
    observaciones: "",
  };
  const samples: Array<Partial<MicroRow> & { rtawN: number; mohosN: number }> = [
    { fechaAnalisis: "2026-10-01", fechaProduccion: "2026-09-30", turno: "II", codigoTanque: "27,4,16", lote: "260910", esterilizado: "ESTERILIZADO", numTanque: "14", rtawN: 200, mohosN: 10, fechaLiberacion: "2026-10-06", colaborador: "JOSE.H" },
    { fechaAnalisis: "2026-10-06", fechaProduccion: "2026-10-04", turno: "III", codigoTanque: "29,1,2", lote: "261004", esterilizado: "ESTERILIZADO", numTanque: "13-14", rtawN: 400, mohosN: 0, fechaLiberacion: "2026-10-11", colaborador: "LOPEZ" },
    { fechaAnalisis: "2026-10-07", fechaProduccion: "2026-10-03", turno: "I", codigoTanque: "29,1,2", lote: "261003", esterilizado: "ESTERILIZADO", numTanque: "14", rtawN: 0, mohosN: 0, fechaLiberacion: "2026-10-12", colaborador: "JOSE.H" },
    { fechaAnalisis: "2026-10-07", fechaProduccion: "2026-10-06", turno: "III", codigoTanque: "29,1,4", lote: "261004", esterilizado: "ESTERILIZADO", numTanque: "14", rtawN: 1000, mohosN: 0, fechaLiberacion: "2026-10-12", colaborador: "MORAN" },
    { fechaAnalisis: "2026-10-09", fechaProduccion: "2026-10-08", turno: "II", codigoTanque: "29,2,3", lote: "261004", esterilizado: "ESTERILIZADO", numTanque: "13-14", rtawN: 1500, mohosN: 0, fechaLiberacion: "2026-10-14", colaborador: "MORAN" },
    { fechaAnalisis: "2026-10-12", fechaProduccion: "2026-10-08", turno: "I", codigoTanque: "29,2,6", lote: "261010", esterilizado: "ESTERILIZADO", numTanque: "13-14", rtawN: 200, mohosN: 0, fechaLiberacion: "2026-10-16", colaborador: "MORAN" },
    { fechaAnalisis: "2026-10-13", fechaProduccion: "2026-10-12", turno: "I", codigoTanque: "29,1,7", lote: "261010", esterilizado: "ESTERILIZADO", numTanque: "13-14", rtawN: 0, mohosN: 0, fechaLiberacion: "2026-10-18", colaborador: "MORAN" },
    { fechaAnalisis: "2026-10-14", fechaProduccion: "2026-10-15", turno: "I", codigoTanque: "29,2,8", lote: "261010", esterilizado: "ESTERILIZADO", numTanque: "13-14", rtawN: 0, mohosN: 0, fechaLiberacion: "2026-10-20", colaborador: "MORAN" },
    { fechaAnalisis: "2026-10-23", fechaProduccion: "2026-10-23", turno: "I", codigoTanque: "32,1,26", lote: "261023", esterilizado: "ESTERILIZADO", numTanque: "14", rtawN: 300, mohosN: 0, fechaLiberacion: "2026-10-28", colaborador: "JIMY" },
    { fechaAnalisis: "2026-10-23", fechaProduccion: "2026-10-21", turno: "II", codigoTanque: "32,4,21", lote: "261021", esterilizado: "ESTERILIZADO", numTanque: "", rtawN: 100, mohosN: 0, fechaLiberacion: "2026-10-28", colaborador: "MORAN" },
    { fechaAnalisis: "2026-10-28", fechaProduccion: "", turno: "", codigoTanque: "32,3,40", lote: "261027", esterilizado: "ESTERILIZADO", numTanque: "", rtawN: 300, mohosN: 0, fechaLiberacion: "2026-11-01", colaborador: "JOSE HERNANDEZ" },
  ];
  return samples.map((s) => ({
    ...lib,
    id: makeId(),
    fechaAnalisis: s.fechaAnalisis || "",
    fechaProduccion: s.fechaProduccion || "",
    turno: (s.turno as Turno) || "",
    lote: s.lote || "",
    parrilla: s.codigoTanque || "",
    codigoTanque: s.codigoTanque || "",
    esterilizado: s.esterilizado || "",
    numTanque: s.numTanque || "",
    rtaw: { kind: "number" as const, value: s.rtawN },
    mohos: { kind: "number" as const, value: s.mohosN },
    fechaLiberacion: s.fechaLiberacion || "",
    colaborador: s.colaborador || "",
    createdAt: new Date().toISOString(),
  }));
}

function loadRows(): MicroRow[] {
  const raw = safeGetJSON<unknown>(STORAGE_KEY, []);
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const out: MicroRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const av = (v: unknown) => {
      if (v && typeof v === "object" && "kind" in (v as object)) return v as MicroRow["rtaw"];
      if (typeof v === "number") return { kind: "number" as const, value: v };
      if (typeof v === "string") return assayFromInput(v);
      return emptyAssay();
    };
    out.push({
      id: String(r.id || makeId()),
      fechaAnalisis: String(r.fechaAnalisis || ""),
      fechaProduccion: String(r.fechaProduccion || ""),
      turno: (r.turno as Turno) || "",
      parrilla: String(r.codigoTanque || r.parrilla || ""),
      lote: String(r.lote || ""),
      rtaw: av(r.rtaw),
      mohos: av(r.mohos),
      cTotales: av(r.cTotales),
      eColi: av(r.eColi),
      enterobacterias: av(r.enterobacterias),
      levaduras: av(r.levaduras),
      sAureus: av(r.sAureus),
      analista: String(r.analista || ""),
      liberado: Boolean(r.liberado ?? true),
      liberadoPor: String(r.liberadoPor || ""),
      fechaLiberacion: String(r.fechaLiberacion || ""),
      observaciones: String(r.observaciones || ""),
      createdAt: String(r.createdAt || new Date().toISOString()),
      codigoTanque: String(r.codigoTanque || ""),
      muestraEnviada: String(r.muestraEnviada || ""),
      pesoMuestra: String(r.pesoMuestra || ""),
      origen: String(r.origen || ""),
      esterilizado: String(r.esterilizado || ""),
      destino: String(r.destino || ""),
      numDiluciones: String(r.numDiluciones || ""),
      numTanque: String(r.numTanque || ""),
      numCajas: String(r.numCajas || ""),
      colaborador: String(r.colaborador || ""),
    });
  }
  return out;
}

type FormState = {
  fechaAnalisis: string;
  fechaProduccion: string;
  turno: Turno;
  codigoTanque: string;
  lote: string;
  origen: string;
  esterilizado: string;
  destino: string;
  numTanque: string;
  rtaw: string;
  mohos: string;
  cTotales: string;
  eColi: string;
  enterobacterias: string;
  levaduras: string;
  sAureus: string;
  analista: string;
  liberadoPor: string;
  fechaLiberacion: string;
  colaborador: string;
};

function emptyForm(): FormState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    fechaAnalisis: today,
    fechaProduccion: "",
    turno: "I",
    codigoTanque: "",
    lote: "",
    origen: "",
    esterilizado: "ESTERILIZADO",
    destino: "",
    numTanque: "",
    rtaw: "",
    mohos: "0",
    cTotales: "<10",
    eColi: "<10",
    enterobacterias: "<10",
    levaduras: "<10",
    sAureus: "<10",
    analista: "ZORKA",
    liberadoPor: "NEREYDA",
    fechaLiberacion: "",
    colaborador: "",
  };
}

function rowToForm(r: MicroRow): FormState {
  return {
    fechaAnalisis: r.fechaAnalisis?.slice(0, 10) || "",
    fechaProduccion: r.fechaProduccion?.slice(0, 10) || "",
    turno: r.turno || "",
    codigoTanque: r.codigoTanque || "",
    lote: r.lote || "",
    origen: r.origen || "",
    esterilizado: r.esterilizado || "ESTERILIZADO",
    destino: r.destino || "",
    numTanque: r.numTanque || "",
    rtaw: assayToDisplay(r.rtaw).replace("—", ""),
    mohos: assayToDisplay(r.mohos).replace("—", ""),
    cTotales: assayToDisplay(r.cTotales).replace("—", "") || "<10",
    eColi: assayToDisplay(r.eColi).replace("—", "") || "<10",
    enterobacterias: assayToDisplay(r.enterobacterias).replace("—", "") || "<10",
    levaduras: assayToDisplay(r.levaduras).replace("—", "") || "<10",
    sAureus: assayToDisplay(r.sAureus).replace("—", "") || "<10",
    analista: r.analista || "ZORKA",
    liberadoPor: r.liberadoPor || "NEREYDA",
    fechaLiberacion: r.fechaLiberacion?.slice(0, 10) || "",
    colaborador: r.colaborador || "",
  };
}

export default function LicorRegistros() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");
  const [timeRange, setTimeRange] = useState<TimeRange>("month");
  const [showChart, setShowChart] = useState(false);
  const [toast, setToast] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let data = loadRows();
    if (data.length === 0) {
      data = seedRows();
      safeSetJSON(STORAGE_KEY, data);
    }
    setRows(data);
    setReady(true);
    const keys = Array.from(new Set(data.map((r) => monthKey(r.fechaAnalisis)).filter(Boolean))).sort().reverse();
    if (keys[0]) setMonth(keys[0]);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const persist = useCallback((next: MicroRow[]) => {
    const res = safeSetJSON(STORAGE_KEY, next);
    if (!res.ok) {
      showToast(res.error || "No se pudo guardar");
      return false;
    }
    setRows(next);
    return true;
  }, []);

  const months = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) {
      const k = monthKey(r.fechaAnalisis);
      if (!k) continue;
      map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [rows]);

  const filtered = useMemo(() => {
    let list = rows;
    if (month) list = list.filter((r) => monthKey(r.fechaAnalisis) === month);
    const t = q.trim().toLowerCase();
    if (t) {
      list = list.filter(
        (r) =>
          (r.lote || "").toLowerCase().includes(t) ||
          (r.codigoTanque || "").toLowerCase().includes(t) ||
          (r.origen || "").toLowerCase().includes(t) ||
          (r.colaborador || "").toLowerCase().includes(t) ||
          (r.analista || "").toLowerCase().includes(t)
      );
    }
    return [...list].sort((a, b) => (b.fechaAnalisis || "").localeCompare(a.fechaAnalisis || ""));
  }, [rows, month, q]);

  const chartRows = useMemo(() => {
    let list = [...rows];
    if (timeRange === "month" && month) {
      list = list.filter((r) => monthKey(r.fechaAnalisis) === month);
    } else if (timeRange === "15d") {
      const from = daysAgo(15);
      list = list.filter((r) => (r.fechaAnalisis || "") >= from);
    } else if (timeRange === "7d") {
      const from = daysAgo(7);
      list = list.filter((r) => (r.fechaAnalisis || "") >= from);
    }
    const byDay = new Map<string, MicroRow>();
    for (const r of list) {
      const k = r.fechaAnalisis?.slice(0, 10) || "";
      if (!k) continue;
      if (!byDay.has(k)) byDay.set(k, r);
    }
    return Array.from(byDay.values()).sort((a, b) => (a.fechaAnalisis || "").localeCompare(b.fechaAnalisis || ""));
  }, [rows, timeRange, month]);

  const openNew = () => {
    setEditingId(null);
    const f = emptyForm();
    if (month) f.fechaAnalisis = `${month}-01`;
    setForm(f);
    setShowForm(true);
  };

  const openEdit = (r: MicroRow) => {
    setEditingId(r.id);
    setForm(rowToForm(r));
    setShowForm(true);
  };

  const handleSave = () => {
    if (!form.lote.trim() && !form.codigoTanque.trim()) {
      showToast("Indique lote o código de tanque");
      return;
    }
    setSaving(true);
    const now = new Date().toISOString();
    const nextRow: MicroRow = {
      id: editingId || makeId(),
      fechaAnalisis: form.fechaAnalisis,
      fechaProduccion: form.fechaProduccion,
      turno: form.turno,
      parrilla: form.codigoTanque.trim(),
      lote: form.lote.trim(),
      rtaw: assayFromInput(form.rtaw),
      mohos: assayFromInput(form.mohos),
      cTotales: assayFromInput(form.cTotales),
      eColi: assayFromInput(form.eColi),
      enterobacterias: assayFromInput(form.enterobacterias),
      levaduras: assayFromInput(form.levaduras),
      sAureus: assayFromInput(form.sAureus),
      analista: form.analista,
      liberado: true,
      liberadoPor: form.liberadoPor || "NEREYDA",
      fechaLiberacion: form.fechaLiberacion || now.slice(0, 10),
      observaciones: "",
      createdAt: now,
      codigoTanque: form.codigoTanque.trim(),
      origen: form.origen.trim(),
      esterilizado: form.esterilizado.trim(),
      destino: form.destino.trim(),
      numTanque: form.numTanque.trim(),
      colaborador: form.colaborador.trim(),
    };
    let next: MicroRow[];
    if (editingId) {
      next = rows.map((r) => (r.id === editingId ? { ...nextRow, id: r.id, createdAt: r.createdAt } : r));
    } else {
      next = [...rows, nextRow];
    }
    if (persist(next)) {
      showToast(editingId ? "Actualizado" : "Registro agregado");
      setShowForm(false);
      const mk = monthKey(nextRow.fechaAnalisis);
      if (mk) setMonth(mk);
    }
    setSaving(false);
  };

  const removeRow = (id: string) => {
    if (!confirm("¿Eliminar este registro?")) return;
    if (persist(rows.filter((r) => r.id !== id))) showToast("Eliminado");
  };

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <p className="text-[14px]" style={{ color: "var(--md-on-surface-variant)" }}>Cargando…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header className="sticky top-0 z-20 h-[64px] flex items-center gap-3 px-4 sm:px-6 border-b" style={{ background: "var(--md-surface-container-low)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
        <Link href="/dashboard/microbiologia/registros" className="p-2 rounded-full hover:bg-[var(--md-surface-container)]" aria-label="Volver"><ArrowLeft size={18} /></Link>
        <Beaker size={18} className="text-[var(--md-primary)] shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>Licor</h1>
          <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Tanque · lote · esterilizado · RTAW / Mohos · colaborador</p>
        </div>
        <button type="button" onClick={() => setShowChart(true)} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-medium border shrink-0" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}><BarChart3 size={16} /> Gráfico</button>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-medium shrink-0" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}><Plus size={16} /><span className="hidden sm:inline">Nuevo</span></button>
      </header>

      <main className="max-w-[1600px] mx-auto px-3 sm:px-5 py-5">
        <div className="mb-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] mb-2" style={{ color: "var(--md-on-surface-variant)" }}>Por mes de análisis</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setMonth("")} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={!month ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>Todos ({rows.length})</button>
            {months.map(([k, n]) => (
              <button key={k} type="button" onClick={() => setMonth(k)} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={month === k ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>{monthLabel(k)} · {n}</button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--md-on-surface-variant)" }} />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar lote, tanque, colaborador…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px] outline-none" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
          </div>
          <p className="text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>{month ? monthLabel(month) : "Todos"} · {filtered.length} registro{filtered.length === 1 ? "" : "s"}</p>
        </div>

        <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">F. ANÁLISIS</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">F. PRODUC.</th>
                  <th className="border border-slate-200/80 px-1 py-2 text-center font-semibold">TURNO</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">CÓD. TANQUE</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">LOTE</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">ORIGEN</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">ESTERILIZ.</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">DESTINO</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-center font-semibold"># TANQUE</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">RTAW</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">MOHOS</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">C.TOT</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">E.COLI</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">ENT.</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">LEV.</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">S.AUR.</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">ANALISTA</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">LIB. POR</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">F. LIBERAC.</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">COLABORADOR</th>
                  <th className="border border-slate-200/80 px-1 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={21} className="px-4 py-12 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>Sin registros.</td></tr>
                ) : (
                  filtered.map((r) => (
                    <tr key={r.id} style={{ color: "var(--md-on-surface)" }}>
                      <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaAnalisis)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaProduccion)}</td>
                      <td className="border border-slate-200/80 px-1 py-1 text-center">{r.turno || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap font-medium">{r.codigoTanque || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 font-semibold tabular-nums">{r.lote || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 max-w-[90px] truncate" title={r.origen}>{r.origen || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-[10px]">{r.esterilizado || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1">{r.destino || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-center">{r.numTanque || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.rtaw)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.mohos)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.cTotales)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.eColi)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.enterobacterias)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.levaduras)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.sAureus)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1">{r.analista || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1">{r.liberadoPor || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaLiberacion)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1">{r.colaborador || "—"}</td>
                      <td className="border border-slate-200/80 px-1 py-1">
                        <div className="flex gap-0.5 justify-center">
                          <button type="button" onClick={() => openEdit(r)} className="p-1 rounded hover:bg-[var(--md-surface-container)]" title="Editar"><Pencil size={14} /></button>
                          <button type="button" onClick={() => removeRow(r.id)} className="p-1 rounded hover:bg-[var(--md-error-container)]" title="Eliminar"><Trash2 size={14} style={{ color: "var(--md-error)" }} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {showChart && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45" onClick={() => setShowChart(false)}>
          <div className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border shadow-xl p-4" style={{ background: "var(--md-surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[15px] font-semibold">Gráfico Licor · RTAW / Mohos</h3>
              <button type="button" onClick={() => setShowChart(false)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)]" aria-label="Cerrar"><X size={18} /></button>
            </div>
            <p className="text-[12px] mb-2" style={{ color: "var(--md-on-surface-variant)" }}>Rango temporal</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {([["month", "Por mes"], ["15d", "Últimos 15 días"], ["7d", "Últimos 7 días"], ["all", "Todo"]] as const).map(([k, lab]) => (
                <button key={k} type="button" onClick={() => setTimeRange(k)} className="h-8 px-3 rounded-full text-[12px] font-medium border" style={timeRange === k ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>{lab}</button>
              ))}
            </div>
            <MicroLoteChart title={timeRange === "month" && month ? `Licor · ${monthLabel(month)}` : timeRange === "15d" ? "Licor · últimos 15 días" : timeRange === "7d" ? "Licor · últimos 7 días" : "Licor · todos"} rows={chartRows} height={280} xKey="fecha" showTypeSelector defaultType="line" />
            <p className="text-[12px] mt-2" style={{ color: "var(--md-on-surface-variant)" }}>{chartRows.length} punto{chartRows.length === 1 ? "" : "s"} · barras, líneas o circular</p>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45" onClick={() => setShowForm(false)}>
          <div className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border shadow-xl" style={{ background: "var(--md-surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b sticky top-0" style={{ background: "var(--md-surface-container-lowest)" }}>
              <h3 className="text-[15px] font-semibold">{editingId ? "Editar licor" : "Nuevo registro licor"}</h3>
              <button type="button" onClick={() => setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)]" aria-label="Cerrar"><X size={18} /></button>
            </div>
            <div className="p-4 grid grid-cols-2 gap-3">
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>F. análisis</span><input type="date" value={form.fechaAnalisis} onChange={(e) => setForm((f) => ({ ...f, fechaAnalisis: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>F. producción</span><input type="date" value={form.fechaProduccion} onChange={(e) => setForm((f) => ({ ...f, fechaProduccion: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Turno</span><select value={form.turno} onChange={(e) => setForm((f) => ({ ...f, turno: e.target.value as Turno }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }}><option value="">—</option><option value="I">I</option><option value="II">II</option><option value="III">III</option></select></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Código tanque</span><input value={form.codigoTanque} onChange={(e) => setForm((f) => ({ ...f, codigoTanque: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Lote</span><input value={form.lote} onChange={(e) => setForm((f) => ({ ...f, lote: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Origen</span><input value={form.origen} onChange={(e) => setForm((f) => ({ ...f, origen: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Esterilizado</span><input value={form.esterilizado} onChange={(e) => setForm((f) => ({ ...f, esterilizado: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Destino</span><input value={form.destino} onChange={(e) => setForm((f) => ({ ...f, destino: e.target.value }))} placeholder="LICOR / MANTECA" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}># Tanque</span><input value={form.numTanque} onChange={(e) => setForm((f) => ({ ...f, numTanque: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              {(["rtaw", "mohos", "cTotales", "eColi", "enterobacterias", "levaduras", "sAureus"] as const).map((k) => (
                <label key={k} className="block"><span className="text-[12px] uppercase" style={{ color: "var(--md-on-surface-variant)" }}>{k}</span><input value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              ))}
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Analista</span><input value={form.analista} onChange={(e) => setForm((f) => ({ ...f, analista: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Liberado por</span><input value={form.liberadoPor} onChange={(e) => setForm((f) => ({ ...f, liberadoPor: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>F. liberación</span><input type="date" value={form.fechaLiberacion} onChange={(e) => setForm((f) => ({ ...f, fechaLiberacion: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Colaborador</span><input value={form.colaborador} onChange={(e) => setForm((f) => ({ ...f, colaborador: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
            </div>
            <div className="px-4 pb-5 flex gap-2">
              <button type="button" onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-[13.5px] font-medium" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}><Save size={16} /> Guardar</button>
              <button type="button" onClick={() => setShowForm(false)} className="h-10 px-4 rounded-full text-[13.5px]" style={{ color: "var(--md-on-surface-variant)" }}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium shadow-lg" style={{ background: "var(--md-on-surface)", color: "var(--md-surface)" }}>{toast}</div>
      )}
    </div>
  );
}
