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

function seedRows(): MicroRow[] {
  const base = {
    fechaProduccion: "",
    parrilla: "",
    lote: "",
    rtaw: emptyAssay(),
    mohos: emptyAssay(),
    cTotales: emptyAssay(),
    eColi: emptyAssay(),
    enterobacterias: emptyAssay(),
    levaduras: emptyAssay(),
    sAureus: emptyAssay(),
    analista: "",
    liberado: false,
    liberadoPor: "",
    fechaLiberacion: "",
    observaciones: "",
  };
  const samples: Array<{
    fecha: string;
    turno: Turno;
    codigo: string;
    hora: string;
    num: string;
    tt: number;
    tm: number;
    origen: string;
    resp: string;
  }> = [
    { fecha: "2026-02-27", turno: "II", codigo: "05,4,21", hora: "8:00 a. m.", num: "11", tt: 135.8, tm: 136.8, origen: "SISA +JAEN", resp: "LOPEZ" },
    { fecha: "2026-02-28", turno: "I", codigo: "05,1,22", hora: "12:55 PM", num: "11", tt: 132.0, tm: 133.2, origen: "SISA +JAEN", resp: "JIMY" },
    { fecha: "2026-02-28", turno: "I", codigo: "05,1,22", hora: "13:25 PM", num: "11", tt: 134.8, tm: 135.6, origen: "SISA +JAEN", resp: "JIMY" },
    { fecha: "2026-02-28", turno: "I", codigo: "05,1,22", hora: "13:55 PM", num: "11", tt: 135.0, tm: 136.0, origen: "SISA +JAEN", resp: "JIMY" },
    { fecha: "2026-02-27", turno: "", codigo: "05,1,18", hora: "", num: "12", tt: 130.0, tm: 128.8, origen: "SISA +JAEN", resp: "JIMY+MARCO" },
  ];
  return samples.map((s) => ({
    ...base,
    id: makeId(),
    fechaAnalisis: s.fecha,
    turno: s.turno,
    codigoTanque: s.codigo,
    hora: s.hora,
    numTanque: s.num,
    tempTanque: s.tt,
    tempTermometro: s.tm,
    diferencia: round1(Math.abs(s.tt - s.tm)),
    origenGrano: s.origen,
    responsable: s.resp,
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
    const num = (v: unknown): number | null => {
      if (typeof v === "number" && Number.isFinite(v)) return v;
      if (typeof v === "string" && v.trim()) {
        const n = Number(v.replace(",", "."));
        return Number.isFinite(n) ? n : null;
      }
      return null;
    };
    const tt = num(r.tempTanque);
    const tm = num(r.tempTermometro);
    let dif = num(r.diferencia);
    if (dif == null && tt != null && tm != null) dif = round1(Math.abs(tt - tm));
    out.push({
      id: String(r.id || makeId()),
      fechaAnalisis: String(r.fechaAnalisis || ""),
      fechaProduccion: "",
      turno: (r.turno as Turno) || "",
      parrilla: String(r.numTanque || ""),
      lote: String(r.codigoTanque || ""),
      rtaw: emptyAssay(),
      mohos: emptyAssay(),
      cTotales: emptyAssay(),
      eColi: emptyAssay(),
      enterobacterias: emptyAssay(),
      levaduras: emptyAssay(),
      sAureus: emptyAssay(),
      analista: String(r.responsable || r.analista || ""),
      liberado: false,
      liberadoPor: "",
      fechaLiberacion: "",
      observaciones: String(r.observaciones || ""),
      createdAt: String(r.createdAt || new Date().toISOString()),
      codigoTanque: String(r.codigoTanque || ""),
      hora: String(r.hora || ""),
      numTanque: String(r.numTanque || ""),
      tempTanque: tt,
      tempTermometro: tm,
      diferencia: dif,
      origenGrano: String(r.origenGrano || r.origen || ""),
      responsable: String(r.responsable || ""),
    });
  }
  return out;
}

type FormState = {
  fechaAnalisis: string;
  turno: Turno;
  codigoTanque: string;
  hora: string;
  numTanque: string;
  tempTanque: string;
  tempTermometro: string;
  origenGrano: string;
  responsable: string;
};

function emptyForm(): FormState {
  return {
    fechaAnalisis: new Date().toISOString().slice(0, 10),
    turno: "I",
    codigoTanque: "",
    hora: "",
    numTanque: "11",
    tempTanque: "",
    tempTermometro: "",
    origenGrano: "",
    responsable: "",
  };
}

function rowToForm(r: MicroRow): FormState {
  return {
    fechaAnalisis: r.fechaAnalisis?.slice(0, 10) || "",
    turno: r.turno || "",
    codigoTanque: r.codigoTanque || "",
    hora: r.hora || "",
    numTanque: r.numTanque || "",
    tempTanque: r.tempTanque != null ? String(r.tempTanque) : "",
    tempTermometro: r.tempTermometro != null ? String(r.tempTermometro) : "",
    origenGrano: r.origenGrano || "",
    responsable: r.responsable || "",
  };
}

export default function ControlTemperatura() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");
  const [toast, setToast] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [showForm, setShowForm] = useState(false);
  const [showChart, setShowChart] = useState(false);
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
          (r.codigoTanque || "").toLowerCase().includes(t) ||
          (r.numTanque || "").toLowerCase().includes(t) ||
          (r.origenGrano || "").toLowerCase().includes(t) ||
          (r.responsable || "").toLowerCase().includes(t) ||
          (r.hora || "").toLowerCase().includes(t)
      );
    }
    return [...list].sort((a, b) => {
      const d = (b.fechaAnalisis || "").localeCompare(a.fechaAnalisis || "");
      if (d) return d;
      return (a.hora || "").localeCompare(b.hora || "");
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
    if (!form.codigoTanque.trim() && !form.numTanque.trim()) {
      showToast("Indique código o # de tanque");
      return;
    }
    setSaving(true);
    const tt = form.tempTanque.trim() ? Number(form.tempTanque.replace(",", ".")) : null;
    const tm = form.tempTermometro.trim() ? Number(form.tempTermometro.replace(",", ".")) : null;
    const dif =
      tt != null && tm != null && Number.isFinite(tt) && Number.isFinite(tm)
        ? round1(Math.abs(tt - tm))
        : null;
    const now = new Date().toISOString();
    const nextRow: MicroRow = {
      id: editingId || makeId(),
      fechaAnalisis: form.fechaAnalisis,
      fechaProduccion: "",
      turno: form.turno,
      parrilla: form.numTanque.trim(),
      lote: form.codigoTanque.trim(),
      rtaw: emptyAssay(),
      mohos: emptyAssay(),
      cTotales: emptyAssay(),
      eColi: emptyAssay(),
      enterobacterias: emptyAssay(),
      levaduras: emptyAssay(),
      sAureus: emptyAssay(),
      analista: form.responsable.trim(),
      liberado: false,
      liberadoPor: "",
      fechaLiberacion: "",
      observaciones: "",
      createdAt: now,
      codigoTanque: form.codigoTanque.trim(),
      hora: form.hora.trim(),
      numTanque: form.numTanque.trim(),
      tempTanque: tt != null && Number.isFinite(tt) ? tt : null,
      tempTermometro: tm != null && Number.isFinite(tm) ? tm : null,
      diferencia: dif,
      origenGrano: form.origenGrano.trim(),
      responsable: form.responsable.trim(),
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
    if (!confirm("¿Eliminar este registro de temperatura?")) return;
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
        <Thermometer size={18} className="text-[var(--md-primary)] shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>Control de temperatura</h1>
          <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Tanque · hora · T° tanque / termómetro · diferencia · origen</p>
        </div>
        <button type="button" onClick={() => setShowChart(true)} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-medium border shrink-0" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
          <BarChart3 size={16} /><span className="hidden sm:inline">Gráfico</span>
        </button>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-medium shrink-0" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>
          <Plus size={16} /><span className="hidden sm:inline">Nuevo registro</span>
        </button>
      </header>

      <main className="max-w-[1200px] mx-auto px-3 sm:px-5 py-5">
        <div className="mb-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] mb-2" style={{ color: "var(--md-on-surface-variant)" }}>Por mes</p>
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
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tanque, origen, responsable…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px] outline-none" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
          </div>
          <p className="text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>{month ? monthLabel(month) : "Todos"} · {filtered.length} registro{filtered.length === 1 ? "" : "s"}</p>
        </div>

        <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] border-collapse">
              <thead>
                <tr style={{ background: "var(--md-surface-container-high)", color: "var(--md-on-surface)" }}>
                  <th className="border border-slate-200/80 px-2 py-2 text-left font-semibold whitespace-nowrap">FECHA</th>
                  <th className="border border-slate-200/80 px-2 py-2 text-center font-semibold">TURNO</th>
                  <th className="border border-slate-200/80 px-2 py-2 text-left font-semibold whitespace-nowrap">CÓD. TANQUE</th>
                  <th className="border border-slate-200/80 px-2 py-2 text-left font-semibold">HORA</th>
                  <th className="border border-slate-200/80 px-2 py-2 text-center font-semibold"># TANQUE</th>
                  <th className="border border-slate-200/80 px-2 py-2 text-right font-semibold">T° TANQUE</th>
                  <th className="border border-slate-200/80 px-2 py-2 text-right font-semibold">T° TERMÓMETRO</th>
                  <th className="border border-slate-200/80 px-2 py-2 text-right font-semibold">DIFERENCIA</th>
                  <th className="border border-slate-200/80 px-2 py-2 text-left font-semibold">ORIGEN GRANO</th>
                  <th className="border border-slate-200/80 px-2 py-2 text-left font-semibold">RESPONSABLE</th>
                  <th className="border border-slate-200/80 px-1 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={11} className="px-4 py-10 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>Sin registros</td></tr>
                ) : (
                  filtered.map((r) => {
                    const difHigh = r.diferencia != null && r.diferencia > 1.5;
                    return (
                      <tr key={r.id} className="hover:bg-black/[0.02]">
                        <td className="border border-slate-200/80 px-2 py-1.5 whitespace-nowrap">{fmtDate(r.fechaAnalisis)}</td>
                        <td className="border border-slate-200/80 px-2 py-1.5 text-center">{r.turno || "—"}</td>
                        <td className="border border-slate-200/80 px-2 py-1.5 font-medium">{r.codigoTanque || "—"}</td>
                        <td className="border border-slate-200/80 px-2 py-1.5">{r.hora || "—"}</td>
                        <td className="border border-slate-200/80 px-2 py-1.5 text-center">{r.numTanque || "—"}</td>
                        <td className="border border-slate-200/80 px-2 py-1.5 text-right tabular-nums">{r.tempTanque != null ? r.tempTanque : "—"}</td>
                        <td className="border border-slate-200/80 px-2 py-1.5 text-right tabular-nums">{r.tempTermometro != null ? r.tempTermometro : "—"}</td>
                        <td className="border border-slate-200/80 px-2 py-1.5 text-right tabular-nums font-medium" style={difHigh ? { color: "var(--md-error)" } : undefined}>{r.diferencia != null ? r.diferencia : "—"}</td>
                        <td className="border border-slate-200/80 px-2 py-1.5">{r.origenGrano || "—"}</td>
                        <td className="border border-slate-200/80 px-2 py-1.5">{r.responsable || "—"}</td>
                        <td className="border border-slate-200/80 px-1 py-1.5">
                          <div className="flex items-center gap-0.5 justify-center">
                            <button type="button" onClick={() => openEdit(r)} className="p-1.5 rounded-lg hover:bg-black/5" aria-label="Editar"><Pencil className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => removeRow(r.id)} className="p-1.5 rounded-lg hover:bg-black/5" aria-label="Eliminar"><Trash2 className="w-3.5 h-3.5" style={{ color: "var(--md-error)" }} /></button>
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
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border shadow-xl p-4 sm:p-5" style={{ background: "var(--md-surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-semibold">{editingId ? "Editar registro" : "Nuevo registro"}</h3>
              <button type="button" onClick={() => setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)]" aria-label="Cerrar"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Fecha</span><input type="date" value={form.fechaAnalisis} onChange={(e) => setForm((f) => ({ ...f, fechaAnalisis: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Turno</span><select value={form.turno} onChange={(e) => setForm((f) => ({ ...f, turno: e.target.value as Turno }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }}><option value="I">I</option><option value="II">II</option><option value="I-II">I-II</option><option value="III">III</option><option value="">—</option></select></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Cód. tanque</span><input value={form.codigoTanque} onChange={(e) => setForm((f) => ({ ...f, codigoTanque: e.target.value }))} placeholder="05,1,22" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Hora</span><input value={form.hora} onChange={(e) => setForm((f) => ({ ...f, hora: e.target.value }))} placeholder="13:25 PM" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}># Tanque</span><input value={form.numTanque} onChange={(e) => setForm((f) => ({ ...f, numTanque: e.target.value }))} placeholder="11" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>T° de tanque</span><input value={form.tempTanque} onChange={(e) => setForm((f) => ({ ...f, tempTanque: e.target.value }))} placeholder="135.8" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>T° de termómetro</span><input value={form.tempTermometro} onChange={(e) => setForm((f) => ({ ...f, tempTermometro: e.target.value }))} placeholder="136.8" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Origen grano</span><input value={form.origenGrano} onChange={(e) => setForm((f) => ({ ...f, origenGrano: e.target.value }))} placeholder="SISA +JAEN" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block col-span-2"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Responsable</span><input value={form.responsable} onChange={(e) => setForm((f) => ({ ...f, responsable: e.target.value }))} placeholder="JIMY" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="h-10 px-4 rounded-full text-[13px] font-medium border" style={{ borderColor: "var(--md-outline-variant)" }}>Cancelar</button>
              <button type="button" onClick={handleSave} disabled={saving} className="h-10 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}><Save size={16} /> Guardar</button>
            </div>
          </div>
        </div>
      )}

      <MicroChartPanel
        modes={["range", "month"]}
        open={showChart}
        onClose={() => setShowChart(false)}
        title="Control de temperatura · T° tanque / termómetro"
        rows={rows}
        defaultMode="month"
        seriesALabel="T° tanque"
        seriesBLabel="T° termómetro"
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-full text-[13px] font-medium shadow-lg" style={{ background: "var(--md-inverse-surface)", color: "var(--md-inverse-on-surface)" }}>{toast}</div>
      )}
    </div>
  );
}
