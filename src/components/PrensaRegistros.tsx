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
      codigoBigBag: String(r.codigoBigBag || ""),
      numBigBag: String(r.numBigBag || ""),
      numPrensa: String(r.numPrensa || ""),
      tiempo: String(r.tiempo || ""),
      presion: String(r.presion || ""),
      bar: String(r.bar || ""),
      origen: String(r.origen || ""),
      tipoPrensa: (r.tipoPrensa as PrensaTipo) || "",
    });
  }
  return out;
}

type FormState = {
  fechaAnalisis: string;
  fechaProduccion: string;
  turno: Turno;
  codigoBigBag: string;
  numBigBag: string;
  numPrensa: string;
  tiempo: string;
  presion: string;
  bar: string;
  origen: string;
  tipoPrensa: PrensaTipo;
  rtaw: string;
  mohos: string;
  eColi: string;
  enterobacterias: string;
  cTotales: string;
  levaduras: string;
  sAureus: string;
  liberado: boolean;
  fechaLiberacion: string;
  analista: string;
};

function emptyForm(): FormState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    fechaAnalisis: today,
    fechaProduccion: "",
    turno: "I",
    codigoBigBag: "",
    numBigBag: "",
    numPrensa: "1",
    tiempo: "20+2",
    presion: "500",
    bar: "100",
    origen: "",
    tipoPrensa: "standar",
    rtaw: "",
    mohos: "",
    eColi: "<10",
    enterobacterias: "<10",
    cTotales: "<10",
    levaduras: "<10",
    sAureus: "<10",
    liberado: false,
    fechaLiberacion: "",
    analista: "ZORKA",
  };
}

function rowToForm(r: MicroRow): FormState {
  return {
    fechaAnalisis: r.fechaAnalisis?.slice(0, 10) || "",
    fechaProduccion: r.fechaProduccion?.slice(0, 10) || "",
    turno: r.turno || "I",
    codigoBigBag: r.codigoBigBag || "",
    numBigBag: r.numBigBag || "",
    numPrensa: r.numPrensa || "",
    tiempo: r.tiempo || "",
    presion: r.presion || "",
    bar: r.bar || "",
    origen: r.origen || "",
    tipoPrensa: r.tipoPrensa || "",
    rtaw: assayToDisplay(r.rtaw).replace("—", ""),
    mohos: assayToDisplay(r.mohos).replace("—", ""),
    eColi: assayToDisplay(r.eColi).replace("—", "") || "<10",
    enterobacterias: assayToDisplay(r.enterobacterias).replace("—", "") || "<10",
    cTotales: assayToDisplay(r.cTotales).replace("—", "") || "<10",
    levaduras: assayToDisplay(r.levaduras).replace("—", "") || "<10",
    sAureus: assayToDisplay(r.sAureus).replace("—", "") || "<10",
    liberado: !!r.liberado,
    fechaLiberacion: r.fechaLiberacion?.slice(0, 10) || "",
    analista: r.analista || "ZORKA",
  };
}

export default function PrensaRegistros() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState<string>("");
  const [toast, setToast] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let data = loadRows();
    if (data.length === 0) {
      const seed = seedForSlug("prensa");
      if (seed?.length) {
        data = seed;
        safeSetJSON(STORAGE_KEY, data);
      }
    }
    setRows(data);
    setReady(true);
    const keys = new Set(data.map((r) => monthKey(r.fechaAnalisis)).filter(Boolean));
    const sorted = Array.from(keys).sort().reverse();
    if (sorted[0]) setMonth(sorted[0]);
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
          (r.codigoBigBag || "").toLowerCase().includes(t) ||
          (r.numBigBag || "").toLowerCase().includes(t) ||
          (r.origen || "").toLowerCase().includes(t) ||
          (r.analista || "").toLowerCase().includes(t) ||
          (r.numPrensa || "").toLowerCase().includes(t)
      );
    }
    return [...list].sort((a, b) => {
      const d = (b.fechaAnalisis || "").localeCompare(a.fechaAnalisis || "");
      if (d) return d;
      return String(a.numBigBag || "").localeCompare(String(b.numBigBag || ""), undefined, { numeric: true });
    });
  }, [rows, month, q]);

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
    if (!form.codigoBigBag.trim() && !form.numBigBag.trim()) {
      showToast("Indique código o # de big bag");
      return;
    }
    setSaving(true);
    const now = new Date().toISOString();
    const nextRow: MicroRow = {
      id: editingId || makeId(),
      fechaAnalisis: form.fechaAnalisis,
      fechaProduccion: form.fechaProduccion,
      turno: form.turno,
      parrilla: form.numBigBag || form.codigoBigBag,
      lote: form.codigoBigBag || form.numBigBag,
      rtaw: assayFromInput(form.rtaw),
      mohos: assayFromInput(form.mohos),
      eColi: assayFromInput(form.eColi),
      enterobacterias: assayFromInput(form.enterobacterias),
      cTotales: assayFromInput(form.cTotales),
      levaduras: assayFromInput(form.levaduras),
      sAureus: assayFromInput(form.sAureus),
      analista: form.analista,
      liberado: form.liberado,
      liberadoPor: form.liberado ? "NEREYDA" : "",
      fechaLiberacion: form.liberado ? form.fechaLiberacion || now.slice(0, 10) : "",
      observaciones: "",
      createdAt: now,
      codigoBigBag: form.codigoBigBag.trim(),
      numBigBag: form.numBigBag.trim(),
      numPrensa: form.numPrensa.trim(),
      tiempo: form.tiempo.trim(),
      presion: form.presion.trim(),
      bar: form.bar.trim(),
      origen: form.origen.trim(),
      tipoPrensa: form.tipoPrensa,
    };
    let next: MicroRow[];
    if (editingId) {
      next = rows.map((r) => (r.id === editingId ? { ...nextRow, createdAt: r.createdAt, id: r.id } : r));
    } else {
      next = [...rows, nextRow];
    }
    if (persist(next)) {
      showToast(editingId ? "Registro actualizado" : "Registro agregado");
      setShowForm(false);
      const mk = monthKey(nextRow.fechaAnalisis);
      if (mk) setMonth(mk);
    }
    setSaving(false);
  };

  const removeRow = (id: string) => {
    if (!confirm("¿Eliminar este registro de prensa?")) return;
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
      <header
        className="sticky top-0 z-20 h-[64px] flex items-center gap-3 px-4 sm:px-6 border-b"
        style={{
          background: "var(--md-surface-container-low)",
          borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
        }}
      >
        <Link href="/dashboard/microbiologia/registros" className="p-2 rounded-full hover:bg-[var(--md-surface-container)]" aria-label="Volver">
          <ArrowLeft size={18} />
        </Link>
        <Gauge size={18} className="text-[var(--md-primary)] shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>Prensa</h1>
          <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Big bag · # prensa · presión · origen · UFC por mes</p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-medium shrink-0" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>
          <Plus size={16} /><span className="hidden sm:inline">Nuevo registro</span>
        </button>
      </header>

      <main className="max-w-[1600px] mx-auto px-3 sm:px-5 py-5">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {(["standar", "organico", "alcalino"] as const).map((t) => (
            <span key={t} className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-semibold tracking-wide" style={{ background: TIPO_STYLE[t].bg, color: TIPO_STYLE[t].fg }}>
              {TIPO_STYLE[t].label}
            </span>
          ))}
          <span className="text-[12px] ml-1" style={{ color: "var(--md-on-surface-variant)" }}>Tipo de producto (Excel)</span>
        </div>

        <div className="mb-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] mb-2" style={{ color: "var(--md-on-surface-variant)" }}>Tablas por mes</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setMonth("")} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={!month ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { background: "var(--md-surface-container-lowest)", color: "var(--md-on-surface-variant)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
              Todos ({rows.length})
            </button>
            {months.map(([k, n]) => (
              <button key={k} type="button" onClick={() => setMonth(k)} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={month === k ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { background: "var(--md-surface-container-lowest)", color: "var(--md-on-surface)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
                {monthLabel(k)} · {n}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--md-on-surface-variant)" }} />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar big bag, origen, prensa, analista…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px] outline-none" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", color: "var(--md-on-surface)" }} />
          </div>
          <p className="text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>{month ? monthLabel(month) : "Todos los meses"} · {filtered.length} registro{filtered.length === 1 ? "" : "s"}</p>
        </div>

        <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-[11.5px] border-collapse">
              <thead>
                <tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}>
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
                  <th className="border border-slate-200/80 px-1 py-2 text-center font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={22} className="px-4 py-12 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>
                      No hay registros{month ? ` en ${monthLabel(month)}` : ""}. Use «Nuevo registro».
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const tip = r.tipoPrensa && TIPO_STYLE[r.tipoPrensa];
                    return (
                      <tr key={r.id} style={{ color: "var(--md-on-surface)" }}>
                        <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaAnalisis)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaProduccion)}</td>
                        <td className="border border-slate-200/80 px-1 py-1 text-center">{r.turno || "—"}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 font-medium whitespace-nowrap">{r.codigoBigBag || "—"}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{r.numBigBag || "—"}</td>
                        <td className="border border-slate-200/80 px-1 py-1 text-center">{r.numPrensa || "—"}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-center">{r.tiempo || "—"}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{r.presion || "—"}</td>
                        <td className="border border-slate-200/80 px-1 py-1 text-right tabular-nums">{r.bar || "—"}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 max-w-[140px] truncate" title={r.origen}>{r.origen || "—"}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.rtaw)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.mohos)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.eColi)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.enterobacterias)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.cTotales)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.levaduras)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.sAureus)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1">{r.liberado ? (<span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium"><CheckCircle2 size={11} /> LIBERADO</span>) : (<span className="text-amber-700">PEND.</span>)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaLiberacion)}</td>
                        <td className="border border-slate-200/80 px-1.5 py-1">{r.analista || "—"}</td>
                        <td className="border border-slate-200/80 px-1 py-1 text-center">{tip ? <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: tip.bg }} title={tip.label} /> : "—"}</td>
                        <td className="border border-slate-200/80 px-1 py-1">
                          <div className="flex items-center gap-0.5 justify-center">
                            <button type="button" onClick={() => openEdit(r)} className="p-1 rounded hover:bg-[var(--md-surface-container)]" title="Editar"><Pencil size={14} /></button>
                            <button type="button" onClick={() => removeRow(r.id)} className="p-1 rounded hover:bg-[var(--md-error-container)]" title="Eliminar"><Trash2 size={14} style={{ color: "var(--md-error)" }} /></button>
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
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45" onClick={() => setShowForm(false)}>
          <div className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border shadow-xl" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b sticky top-0" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
              <h3 className="text-[15px] font-semibold" style={{ color: "var(--md-on-surface)" }}>{editingId ? "Editar registro de prensa" : "Nuevo registro de prensa"}</h3>
              <button type="button" onClick={() => setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)]" aria-label="Cerrar"><X size={18} /></button>
            </div>
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {([
                ["fechaAnalisis", "F. análisis", "date"],
                ["fechaProduccion", "F. producción", "date"],
                ["turno", "Turno", "turno"],
                ["codigoBigBag", "Código big bag", "text"],
                ["numBigBag", "# big bag", "text"],
                ["numPrensa", "# prensa", "text"],
                ["tiempo", "Tiempo", "text"],
                ["presion", "Presión", "text"],
                ["bar", "Bar", "text"],
                ["origen", "Origen", "text"],
                ["tipoPrensa", "Tipo", "tipo"],
                ["rtaw", "RTAW", "text"],
                ["mohos", "Mohos", "text"],
                ["eColi", "E.coli", "text"],
                ["enterobacterias", "Enterobacterias", "text"],
                ["cTotales", "C. totales", "text"],
                ["levaduras", "Levaduras", "text"],
                ["sAureus", "S. aureus", "text"],
                ["analista", "Analista", "text"],
                ["fechaLiberacion", "F. liberación", "date"],
              ] as const).map(([key, label, kind]) => (
                <label key={key} className="block">
                  <span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>{label}</span>
                  {kind === "turno" ? (
                    <select value={form.turno} onChange={(e) => setForm((f) => ({ ...f, turno: e.target.value as Turno }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)", background: "var(--md-surface-container-lowest)" }}>
                      <option value="I">I</option><option value="II">II</option><option value="III">III</option><option value="I-II">I-II</option>
                    </select>
                  ) : kind === "tipo" ? (
                    <select value={form.tipoPrensa} onChange={(e) => setForm((f) => ({ ...f, tipoPrensa: e.target.value as PrensaTipo }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)", background: "var(--md-surface-container-lowest)" }}>
                      <option value="standar">STANDAR</option><option value="organico">ORGÁNICO</option><option value="alcalino">ALCALINO</option><option value="">—</option>
                    </select>
                  ) : (
                    <input type={kind} value={String(form[key] ?? "")} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)", background: "var(--md-surface-container-lowest)" }} />
                  )}
                </label>
              ))}
              <label className="flex items-center gap-2 col-span-2 sm:col-span-1 mt-2">
                <input type="checkbox" checked={form.liberado} onChange={(e) => setForm((f) => ({ ...f, liberado: e.target.checked, fechaLiberacion: e.target.checked ? f.fechaLiberacion || new Date().toISOString().slice(0, 10) : "" }))} />
                <span className="text-[13px]" style={{ color: "var(--md-on-surface)" }}>Liberado</span>
              </label>
            </div>
            <div className="px-4 pb-5 flex gap-2">
              <button type="button" onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-[13.5px] font-medium disabled:opacity-60" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>
                <Save size={16} /> {saving ? "Guardando…" : "Guardar"}
              </button>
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
