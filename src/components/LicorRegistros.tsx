"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  Save,
  FlaskConical,
  X,
  Pencil,
  CheckCircle2,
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
import { seedForSlug } from "@/lib/micro-seed";
import MicroChartPanel from "@/components/MicroChartPanel";

const STORAGE_KEY = "romex_micro_licor";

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
      parrilla: String(r.numTanque || r.parrilla || ""),
      lote: String(r.lote || ""),
      rtaw: av(r.rtaw),
      mohos: av(r.mohos),
      cTotales: av(r.cTotales ?? r.cTot),
      eColi: av(r.eColi ?? r.ecoli),
      enterobacterias: av(r.enterobacterias),
      levaduras: av(r.levaduras),
      sAureus: av(r.sAureus),
      analista: String(r.analista || ""),
      liberado: Boolean(r.liberado),
      liberadoPor: String(r.liberadoPor || ""),
      fechaLiberacion: String(r.fechaLiberacion || ""),
      observaciones: String(r.observaciones || ""),
      codigoTanque: String(r.codigoTanque || ""),
      numTanque: String(r.numTanque || ""),
      origen: String(r.origen || ""),
      esterilizado: String(r.esterilizado || ""),
      destino: String(r.destino || ""),
      colaborador: String(r.colaborador || ""),
      muestraEnviada: String(r.muestraEnviada || ""),
      pesoMuestra: String(r.pesoMuestra || r.peso || ""),
      numDiluciones: String(r.numDiluciones || ""),
      numCajas: String(r.numCajas || ""),
      createdAt: String(r.createdAt || new Date().toISOString()),
    });
  }
  return out;
}

type FormState = {
  fechaAnalisis: string;
  fechaProduccion: string;
  turno: Turno | "";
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
  muestraEnviada: string;
  peso: string;
  numDiluciones: string;
  numCajas: string;
};

const emptyForm = (): FormState => ({
  fechaAnalisis: "",
  fechaProduccion: "",
  turno: "",
  codigoTanque: "",
  lote: "",
  origen: "",
  esterilizado: "",
  destino: "",
  numTanque: "",
  rtaw: "",
  mohos: "",
  cTotales: "",
  eColi: "",
  enterobacterias: "",
  levaduras: "",
  sAureus: "",
  analista: "",
  liberadoPor: "",
  fechaLiberacion: "",
  colaborador: "",
  muestraEnviada: "",
  peso: "",
  numDiluciones: "",
  numCajas: "",
});

function rowToForm(r: MicroRow): FormState {
  return {
    fechaAnalisis: r.fechaAnalisis || "",
    fechaProduccion: r.fechaProduccion || "",
    turno: r.turno || "",
    codigoTanque: r.codigoTanque || "",
    lote: r.lote || "",
    origen: r.origen || "",
    esterilizado: r.esterilizado || "",
    destino: r.destino || "",
    numTanque: r.numTanque || r.parrilla || "",
    rtaw: assayToDisplay(r.rtaw),
    mohos: assayToDisplay(r.mohos),
    cTotales: assayToDisplay(r.cTotales),
    eColi: assayToDisplay(r.eColi),
    enterobacterias: assayToDisplay(r.enterobacterias),
    levaduras: assayToDisplay(r.levaduras),
    sAureus: assayToDisplay(r.sAureus),
    analista: r.analista || "",
    liberadoPor: r.liberadoPor || "",
    fechaLiberacion: r.fechaLiberacion || "",
    colaborador: r.colaborador || "",
    muestraEnviada: r.muestraEnviada || "",
    peso: r.pesoMuestra || "",
    numDiluciones: r.numDiluciones || "",
    numCajas: r.numCajas || "",
  };
}

export default function LicorRegistros() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");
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
      const seed = seedForSlug("licor");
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
          (r.lote || "").toLowerCase().includes(t) ||
          (r.codigoTanque || "").toLowerCase().includes(t) ||
          (r.origen || "").toLowerCase().includes(t) ||
          (r.destino || "").toLowerCase().includes(t) ||
          (r.analista || "").toLowerCase().includes(t) ||
          (r.colaborador || "").toLowerCase().includes(t)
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
    if (!form.lote.trim() && !form.codigoTanque.trim()) {
      showToast("Indique lote o código de tanque");
      return;
    }
    const nextRow: MicroRow = {
      id: editId || makeId(),
      fechaAnalisis: form.fechaAnalisis,
      fechaProduccion: form.fechaProduccion,
      turno: form.turno as Turno,
      parrilla: form.numTanque.trim(),
      lote: form.lote.trim(),
      rtaw: assayFromInput(form.rtaw),
      mohos: assayFromInput(form.mohos),
      cTotales: assayFromInput(form.cTotales),
      eColi: assayFromInput(form.eColi),
      enterobacterias: assayFromInput(form.enterobacterias),
      levaduras: assayFromInput(form.levaduras),
      sAureus: assayFromInput(form.sAureus),
      analista: form.analista.trim(),
      liberado: Boolean(form.liberadoPor),
      liberadoPor: form.liberadoPor.trim(),
      fechaLiberacion: form.fechaLiberacion,
      observaciones: "",
      codigoTanque: form.codigoTanque.trim(),
      numTanque: form.numTanque.trim(),
      origen: form.origen.trim(),
      esterilizado: form.esterilizado.trim(),
      destino: form.destino.trim(),
      colaborador: form.colaborador.trim(),
      muestraEnviada: form.muestraEnviada.trim(),
      pesoMuestra: form.peso.trim(),
      numDiluciones: form.numDiluciones.trim(),
      numCajas: form.numCajas.trim(),
      createdAt: new Date().toISOString(),
    };
    let next: MicroRow[];
    if (editId) next = rows.map((r) => (r.id === editId ? nextRow : r));
    else next = [nextRow, ...rows];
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
          <h1 className="text-[17px] font-semibold tracking-tight" style={{ color: "var(--md-on-surface)" }}>Licor</h1>
          <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Tanque · esterilizado · destino · UFC · colaborador</p>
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
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar lote, tanque, origen, colaborador…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)", background: "var(--md-surface-container-lowest)" }} />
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
                <tr><td colSpan={21} className="px-4 py-10 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>Sin registros en este mes</td></tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-black/[0.02]">
                    <td className="border border-slate-200/80 px-1.5 py-1.5 whitespace-nowrap">{fmtDate(r.fechaAnalisis)}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 whitespace-nowrap">{fmtDate(r.fechaProduccion)}</td>
                    <td className="border border-slate-200/80 px-1 py-1.5 text-center">{r.turno || "—"}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 font-medium">{r.codigoTanque || "—"}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5">{r.lote || "—"}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5">{r.origen || "—"}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5">{r.esterilizado || "—"}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5">{r.destino || "—"}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 text-center">{r.numTanque || r.parrilla || "—"}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.rtaw)}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.mohos)}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.cTotales)}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.eColi)}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.enterobacterias)}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.levaduras)}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 text-right tabular-nums">{assayToDisplay(r.sAureus)}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5">{r.analista || "—"}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5">{r.liberadoPor || "—"}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5 whitespace-nowrap">{fmtDate(r.fechaLiberacion)}</td>
                    <td className="border border-slate-200/80 px-1.5 py-1.5">{r.colaborador || "—"}</td>
                    <td className="border border-slate-200/80 px-1 py-1.5">
                      <div className="flex items-center gap-0.5 justify-center">
                        <button type="button" onClick={() => openEdit(r)} className="p-1.5 rounded-lg hover:bg-black/5" aria-label="Editar"><Pencil className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => remove(r.id)} className="p-1.5 rounded-lg hover:bg-black/5" aria-label="Eliminar"><Trash2 className="w-3.5 h-3.5" style={{ color: "var(--md-error)" }} /></button>
                      </div>
                    </td>
                  </tr>
                ))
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
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Cód. tanque</span><input value={form.codigoTanque} onChange={(e) => setForm((f) => ({ ...f, codigoTanque: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Lote</span><input value={form.lote} onChange={(e) => setForm((f) => ({ ...f, lote: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Origen</span><input value={form.origen} onChange={(e) => setForm((f) => ({ ...f, origen: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Esterilizado</span><input value={form.esterilizado} onChange={(e) => setForm((f) => ({ ...f, esterilizado: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Destino</span><input value={form.destino} onChange={(e) => setForm((f) => ({ ...f, destino: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}># Tanque</span><input value={form.numTanque} onChange={(e) => setForm((f) => ({ ...f, numTanque: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>RTAW</span><input value={form.rtaw} onChange={(e) => setForm((f) => ({ ...f, rtaw: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Mohos</span><input value={form.mohos} onChange={(e) => setForm((f) => ({ ...f, mohos: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>C.tot</span><input value={form.cTotales} onChange={(e) => setForm((f) => ({ ...f, cTotales: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>E.coli</span><input value={form.eColi} onChange={(e) => setForm((f) => ({ ...f, eColi: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Enterobacterias</span><input value={form.enterobacterias} onChange={(e) => setForm((f) => ({ ...f, enterobacterias: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Levaduras</span><input value={form.levaduras} onChange={(e) => setForm((f) => ({ ...f, levaduras: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>S.aureus</span><input value={form.sAureus} onChange={(e) => setForm((f) => ({ ...f, sAureus: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Analista</span><input value={form.analista} onChange={(e) => setForm((f) => ({ ...f, analista: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Lib. por</span><input value={form.liberadoPor} onChange={(e) => setForm((f) => ({ ...f, liberadoPor: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>F. liberación</span><input type="date" value={form.fechaLiberacion} onChange={(e) => setForm((f) => ({ ...f, fechaLiberacion: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Colaborador</span><input value={form.colaborador} onChange={(e) => setForm((f) => ({ ...f, colaborador: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Muestra enviada</span><input value={form.muestraEnviada} onChange={(e) => setForm((f) => ({ ...f, muestraEnviada: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Peso</span><input value={form.peso} onChange={(e) => setForm((f) => ({ ...f, peso: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}># Diluciones</span><input value={form.numDiluciones} onChange={(e) => setForm((f) => ({ ...f, numDiluciones: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}># Cajas</span><input value={form.numCajas} onChange={(e) => setForm((f) => ({ ...f, numCajas: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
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
        title="Licor · UFC y tendencia"
        rows={rows}
        defaultMode="month"
        seriesALabel="RTAW"
        seriesBLabel="Mohos"
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-full text-[13px] font-medium shadow-lg inline-flex items-center gap-2" style={{ background: "var(--md-inverse-surface)", color: "var(--md-inverse-on-surface)" }}>
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}
    </div>
  );
}
