"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  Save,
  Gauge,
  X,
  Pencil,
  CheckCircle2,
  BarChart3,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import type { MicroRow, PrensaTipo, Turno } from "@/lib/micro-types";
import {
  assayFromInput,
  assayToDisplay,
  emptyAssay,
  makeId,
} from "@/lib/micro-types";
import { seedForSlug } from "@/lib/micro-seed";
import MicroChartPanel from "@/components/MicroChartPanel";

const STORAGE_KEY = "romex_micro_prensa";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const TIPO_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  standar: { bg: "#ea580c", fg: "#fff", label: "STANDAR" },
  organico: { bg: "#16a34a", fg: "#fff", label: "ORGÁNICO" },
  alcalino: { bg: "#9333ea", fg: "#fff", label: "ALCALINO" },
};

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
  const mi = Number(m) - 1;
  return `${MESES[mi] || m} ${y}`;
}

function loadRows(): MicroRow[] {
  const raw = safeGetJSON<unknown>(STORAGE_KEY, []);
  if (!Array.isArray(raw)) return [];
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
      parrilla: String(r.parrilla || r.numBigBag || ""),
      lote: String(r.lote || r.codigoBigBag || ""),
      rtaw: av(r.rtaw),
      mohos: av(r.mohos),
      eColi: av(r.eColi),
      enterobacterias: av(r.enterobacterias),
      cTotales: av(r.cTotales),
      levaduras: av(r.levaduras),
      sAureus: av(r.sAureus),
      liberado: Boolean(r.liberado),
      liberadoPor: String(r.liberadoPor || ""),
      fechaLiberacion: String(r.fechaLiberacion || ""),
      analista: String(r.analista || ""),
      observaciones: String(r.observaciones || ""),
      tipoPrensa: (r.tipoPrensa as PrensaTipo) || "standar",
      codigoBigBag: String(r.codigoBigBag || ""),
      numBigBag: String(r.numBigBag || ""),
      numPrensa: String(r.numPrensa || ""),
      tiempo: String(r.tiempo || ""),
      presion: String(r.presion || ""),
      bar: String(r.bar || ""),
      origen: String(r.origen || ""),
      createdAt: String(r.createdAt || new Date().toISOString()),
    });
  }
  return out;
}

type FormState = {
  fechaAnalisis: string;
  fechaProduccion: string;
  turno: Turno | "";
  codigoBigBag: string;
  numBigBag: string;
  numPrensa: string;
  tiempo: string;
  presion: string;
  bar: string;
  origen: string;
  rtaw: string;
  mohos: string;
  ecoli: string;
  enterobacterias: string;
  cTot: string;
  levaduras: string;
  sAureus: string;
  liberado: string;
  fechaLiberacion: string;
  analista: string;
  tipoPrensa: PrensaTipo;
  observaciones: string;
};

const emptyForm = (): FormState => ({
  fechaAnalisis: "",
  fechaProduccion: "",
  turno: "",
  codigoBigBag: "",
  numBigBag: "",
  numPrensa: "",
  tiempo: "",
  presion: "",
  bar: "",
  origen: "",
  rtaw: "",
  mohos: "",
  ecoli: "",
  enterobacterias: "",
  cTot: "",
  levaduras: "",
  sAureus: "",
  liberado: "",
  fechaLiberacion: "",
  analista: "",
  tipoPrensa: "standar",
  observaciones: "",
});

function rowToForm(r: MicroRow): FormState {
  return {
    fechaAnalisis: r.fechaAnalisis || "",
    fechaProduccion: r.fechaProduccion || "",
    turno: r.turno || "",
    codigoBigBag: r.codigoBigBag || "",
    numBigBag: r.numBigBag || r.parrilla || "",
    numPrensa: r.numPrensa || "",
    tiempo: r.tiempo || "",
    presion: r.presion || "",
    bar: r.bar || "",
    origen: r.origen || "",
    rtaw: assayToDisplay(r.rtaw),
    mohos: assayToDisplay(r.mohos),
    ecoli: assayToDisplay(r.eColi),
    enterobacterias: assayToDisplay(r.enterobacterias),
    cTot: assayToDisplay(r.cTotales),
    levaduras: assayToDisplay(r.levaduras),
    sAureus: assayToDisplay(r.sAureus),
    liberado: r.liberado ? (r.liberadoPor || "LIBERADO") : "",
    fechaLiberacion: r.fechaLiberacion || "",
    analista: r.analista || "",
    tipoPrensa: r.tipoPrensa || "standar",
    observaciones: r.observaciones || "",
  };
}

export default function PrensaRegistros() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [toast, setToast] = useState("");
  const [chartOpen, setChartOpen] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  useEffect(() => {
    const data = loadRows();
    if (data.length === 0) {
      const seed = seedForSlug("prensa");
      if (seed?.length) {
        setRows(seed);
        safeSetJSON(STORAGE_KEY, seed);
        const keys = Array.from(new Set(seed.map((r) => monthKey(r.fechaAnalisis)).filter(Boolean))).sort().reverse();
        if (keys[0]) setMonth(keys[0]);
        return;
      }
    }
    setRows(data);
    const keys = Array.from(new Set(data.map((r) => monthKey(r.fechaAnalisis)).filter(Boolean))).sort().reverse();
    if (keys[0]) setMonth(keys[0]);
  }, []);

  const persist = useCallback((next: MicroRow[]) => {
    setRows(next);
    safeSetJSON(STORAGE_KEY, next);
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
    if (q.trim()) {
      const t = q.trim().toLowerCase();
      list = list.filter(
        (r) =>
          (r.codigoBigBag || "").toLowerCase().includes(t) ||
          (r.numBigBag || "").toLowerCase().includes(t) ||
          (r.origen || "").toLowerCase().includes(t) ||
          (r.analista || "").toLowerCase().includes(t) ||
          (r.lote || "").toLowerCase().includes(t)
      );
    }
    return list.slice().sort((a, b) => (b.fechaAnalisis || "").localeCompare(a.fechaAnalisis || ""));
  }, [rows, month, q]);

  const openNew = () => {
    setEditId(null);
    const f = emptyForm();
    if (month) f.fechaAnalisis = `${month}-01`;
    setForm(f);
    setOpen(true);
  };

  const openEdit = (r: MicroRow) => {
    setEditId(r.id);
    setForm(rowToForm(r));
    setOpen(true);
  };

  const save = () => {
    if (!form.codigoBigBag.trim() && !form.numBigBag.trim()) {
      showToast("Indique código o # de big bag");
      return;
    }
    const nextRow: MicroRow = {
      id: editId || makeId(),
      fechaAnalisis: form.fechaAnalisis,
      fechaProduccion: form.fechaProduccion,
      turno: form.turno as Turno,
      parrilla: form.numBigBag || form.codigoBigBag,
      lote: form.codigoBigBag || form.numBigBag,
      rtaw: assayFromInput(form.rtaw),
      mohos: assayFromInput(form.mohos),
      eColi: assayFromInput(form.ecoli),
      enterobacterias: assayFromInput(form.enterobacterias),
      cTotales: assayFromInput(form.cTot),
      levaduras: assayFromInput(form.levaduras),
      sAureus: assayFromInput(form.sAureus),
      liberado: Boolean(form.liberado && form.liberado !== "" && form.liberado.toLowerCase() !== "pendiente"),
      liberadoPor: form.liberado.trim(),
      fechaLiberacion: form.fechaLiberacion,
      analista: form.analista.trim(),
      observaciones: form.observaciones.trim(),
      tipoPrensa: form.tipoPrensa,
      codigoBigBag: form.codigoBigBag.trim(),
      numBigBag: form.numBigBag.trim(),
      numPrensa: form.numPrensa.trim(),
      tiempo: form.tiempo.trim(),
      presion: form.presion.trim(),
      bar: form.bar.trim(),
      origen: form.origen.trim(),
      createdAt: new Date().toISOString(),
    };
    let next: MicroRow[];
    if (editId) {
      next = rows.map((r) => (r.id === editId ? nextRow : r));
    } else {
      next = [nextRow, ...rows];
    }
    persist(next);
    const mk = monthKey(nextRow.fechaAnalisis);
    if (mk) setMonth(mk);
    setOpen(false);
    showToast(editId ? "Registro actualizado" : "Registro guardado");
  };

  const remove = (id: string) => {
    if (!confirm("¿Eliminar este registro?")) return;
    persist(rows.filter((r) => r.id !== id));
    showToast("Eliminado");
  };

  return (
    <div className="min-h-full pb-16">
      <header
        className="sticky top-0 z-20 border-b px-4 py-3 flex flex-wrap items-center gap-3"
        style={{
          background: "color-mix(in srgb, var(--md-surface) 92%, transparent)",
          backdropFilter: "blur(12px)",
          borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)",
        }}
      >
        <Link href="/dashboard/microbiologia" className="inline-flex items-center gap-1.5 text-[13px] font-medium" style={{ color: "var(--md-primary)" }}>
          <ArrowLeft className="w-4 h-4" /> Área de análisis
        </Link>
        <div className="flex-1 min-w-[160px]">
          <h1 className="text-[17px] font-semibold tracking-tight" style={{ color: "var(--md-on-surface)" }}>Prensa</h1>
          <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Big bag · # prensa · presión · origen · UFC por mes</p>
        </div>
        <button type="button" onClick={() => setChartOpen(true)} className="h-10 px-3.5 rounded-full inline-flex items-center gap-2 text-[13px] font-medium border" style={{ borderColor: "var(--md-outline-variant)", color: "var(--md-on-surface)" }}>
          <BarChart3 className="w-4 h-4" /> Gráfico
        </button>
        <button type="button" onClick={openNew} className="h-10 px-4 rounded-full inline-flex items-center gap-2 text-[13px] font-semibold" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>
          <Plus className="w-4 h-4" /> Nuevo
        </button>
      </header>

      <div className="px-4 pt-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--md-on-surface-variant)" }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar big bag, origen, analista…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)", background: "var(--md-surface-container-lowest)" }} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setMonth("")} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={!month ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { background: "var(--md-surface-container-lowest)", color: "var(--md-on-surface-variant)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
            Todos ({rows.length})
          </button>
          {months.map(([k, n]) => (
            <button key={k} type="button" onClick={() => setMonth(k)} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={month === k ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { background: "var(--md-surface-container-lowest)", color: "var(--md-on-surface)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
              {monthLabel(k)} ({n})
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4 overflow-x-auto">
        <div className="rounded-2xl border overflow-hidden" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
          <table className="w-full text-[12px] border-collapse min-w-[1400px]">
            <thead>
              <tr style={{ background: "var(--md-surface-container-high)", color: "var(--md-on-surface)" }}>
                <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">F. ANÁLISIS</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">F. PRODUCCIÓN</th>
                <th className="border border-slate-200/80 px-1 py-2 text-center font-semibold">TURNO</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">CÓD. BIG BAG</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold whitespace-nowrap"># BIG BAG</th>
                <th className="border border-slate-200/80 px-1 py-2 text-center font-semibold"># PRENSA</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-center font-semibold">TIEMPO</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">PRESIÓN</th>
                <th className="border border-slate-200/80 px-1 py-2 text-right font-semibold">BAR</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">ORIGEN</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">RTAW</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">MOHOS</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">E.COLI</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">ENT.</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">C.TOT</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">LEV.</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">S.AUR.</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">LIBERADO</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">F. LIBERAC.</th>
                <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">ANALISTA</th>
                <th className="border border-slate-200/80 px-1 py-2 text-center font-semibold">TIPO</th>
                <th className="border border-slate-200/80 px-1 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={22} className="px-4 py-10 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>Sin registros en este mes</td></tr>
              ) : (
                filtered.map((r) => {
                  const tip = TIPO_STYLE[r.tipoPrensa || "standar"] || TIPO_STYLE.standar;
                  return (
                    <tr key={r.id} className="hover:bg-black/[0.02]">
                      <td className="border border-slate-200/80 px-1.5 py-1.5 whitespace-nowrap">{fmtDate(r.fechaAnalisis)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 whitespace-nowrap">{fmtDate(r.fechaProduccion)}</td>
                      <td className="border border-slate-200/80 px-1 py-1.5 text-center">{r.turno || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 font-medium">{r.codigoBigBag || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{r.numBigBag || r.parrilla || "—"}</td>
                      <td className="border border-slate-200/80 px-1 py-1.5 text-center">{r.numPrensa || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-center">{r.tiempo || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{r.presion || "—"}</td>
                      <td className="border border-slate-200/80 px-1 py-1.5 text-right tabular-nums">{r.bar || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5">{r.origen || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.rtaw)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.mohos)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.eColi)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.enterobacterias)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.cTotales)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.levaduras)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.sAureus)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5">{r.liberado ? (r.liberadoPor || "LIBERADO") : "PEND."}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5 whitespace-nowrap">{fmtDate(r.fechaLiberacion)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1.5">{r.analista || "—"}</td>
                      <td className="border border-slate-200/80 px-1 py-1.5 text-center">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold" style={{ background: tip.bg, color: tip.fg }}>{tip.label}</span>
                      </td>
                      <td className="border border-slate-200/80 px-1 py-1.5">
                        <div className="flex items-center gap-0.5 justify-center">
                          <button type="button" onClick={() => openEdit(r)} className="p-1.5 rounded-lg hover:bg-black/5" aria-label="Editar"><Pencil className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => remove(r.id)} className="p-1.5 rounded-lg hover:bg-black/5" aria-label="Eliminar"><Trash2 className="w-3.5 h-3.5" style={{ color: "var(--md-error)" }} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45" onClick={() => setOpen(false)}>
          <div className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border shadow-xl p-4 sm:p-5" style={{ background: "var(--md-surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-semibold">{editId ? "Editar registro" : "Nuevo registro"}</h3>
              <button type="button" onClick={() => setOpen(false)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)]" aria-label="Cerrar"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>F. análisis</span><input type="date" value={form.fechaAnalisis} onChange={(e) => setForm((f) => ({ ...f, fechaAnalisis: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>F. producción</span><input type="date" value={form.fechaProduccion} onChange={(e) => setForm((f) => ({ ...f, fechaProduccion: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Turno</span><select value={form.turno} onChange={(e) => setForm((f) => ({ ...f, turno: e.target.value as Turno }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }}><option value="">—</option><option value="I">I</option><option value="II">II</option><option value="I-II">I-II</option><option value="III">III</option></select></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Cód. big bag</span><input value={form.codigoBigBag} onChange={(e) => setForm((f) => ({ ...f, codigoBigBag: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}># Big bag</span><input value={form.numBigBag} onChange={(e) => setForm((f) => ({ ...f, numBigBag: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}># Prensa</span><input value={form.numPrensa} onChange={(e) => setForm((f) => ({ ...f, numPrensa: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Tiempo</span><input value={form.tiempo} onChange={(e) => setForm((f) => ({ ...f, tiempo: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Presión</span><input value={form.presion} onChange={(e) => setForm((f) => ({ ...f, presion: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Bar</span><input value={form.bar} onChange={(e) => setForm((f) => ({ ...f, bar: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block col-span-2"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Origen</span><input value={form.origen} onChange={(e) => setForm((f) => ({ ...f, origen: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>RTAW</span><input value={form.rtaw} onChange={(e) => setForm((f) => ({ ...f, rtaw: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Mohos</span><input value={form.mohos} onChange={(e) => setForm((f) => ({ ...f, mohos: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>E.coli</span><input value={form.ecoli} onChange={(e) => setForm((f) => ({ ...f, ecoli: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Enterobacterias</span><input value={form.enterobacterias} onChange={(e) => setForm((f) => ({ ...f, enterobacterias: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>C.tot</span><input value={form.cTot} onChange={(e) => setForm((f) => ({ ...f, cTot: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Levaduras</span><input value={form.levaduras} onChange={(e) => setForm((f) => ({ ...f, levaduras: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>S.aureus</span><input value={form.sAureus} onChange={(e) => setForm((f) => ({ ...f, sAureus: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Liberado</span><input value={form.liberado} onChange={(e) => setForm((f) => ({ ...f, liberado: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>F. liberación</span><input type="date" value={form.fechaLiberacion} onChange={(e) => setForm((f) => ({ ...f, fechaLiberacion: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Analista</span><input value={form.analista} onChange={(e) => setForm((f) => ({ ...f, analista: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Tipo</span><select value={form.tipoPrensa} onChange={(e) => setForm((f) => ({ ...f, tipoPrensa: e.target.value as PrensaTipo }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }}><option value="standar">Standar</option><option value="organico">Orgánico</option><option value="alcalino">Alcalino</option></select></label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="h-10 px-4 rounded-full text-[13px] font-medium border" style={{ borderColor: "var(--md-outline-variant)" }}>Cancelar</button>
              <button type="button" onClick={save} className="h-10 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}><Save size={16} /> Guardar</button>
            </div>
          </div>
        </div>
      )}

      <MicroChartPanel
        modes={["range", "month"]}
        open={chartOpen}
        onClose={() => setChartOpen(false)}
        title="Prensa · UFC y tendencia"
        rows={rows}
        defaultMode="month"
        seriesALabel="RTAW"
        seriesBLabel="Mohos"
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-full text-[13px] font-medium shadow-lg" style={{ background: "var(--md-inverse-surface)", color: "var(--md-inverse-on-surface)" }}>{toast}</div>
      )}
    </div>
  );
}
