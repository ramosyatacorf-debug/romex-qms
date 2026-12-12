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
  CheckCircle2,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import type { DilucionNivel, MicroRow } from "@/lib/micro-types";
import {
  assayFromInput,
  assayToDisplay,
  emptyAssay,
  makeId,
} from "@/lib/micro-types";
import { seedForSlug } from "@/lib/micro-seed";

const STORAGE_KEY = "romex_micro_torta_trozada_lima";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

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
    const dil = String(r.dilucion || "").toUpperCase().trim();
    let dilucion: DilucionNivel = "";
    if (dil.startsWith("SEG")) dilucion = "SEGUNDA";
    else if (dil.startsWith("TER")) dilucion = "TERCERA";
    else if (dil.startsWith("PRI")) dilucion = "PRIMERA";
    else if (dil) dilucion = dil as DilucionNivel;

    out.push({
      id: String(r.id || makeId()),
      fechaAnalisis: String(r.fechaAnalisis || ""),
      fechaProduccion: String(r.fechaProduccion || ""),
      turno: "",
      parrilla: String(r.codigoMuestra || r.parrilla || ""),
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
      codigoMuestra: String(r.codigoMuestra || ""),
      dilucion,
    });
  }
  return out;
}

type FormState = {
  fechaAnalisis: string;
  lote: string;
  codigoMuestra: string;
  dilucion: DilucionNivel;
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
};

function emptyForm(): FormState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    fechaAnalisis: today,
    lote: "",
    codigoMuestra: "",
    dilucion: "SEGUNDA",
    rtaw: "",
    mohos: "0",
    cTotales: "<10",
    eColi: "<10",
    enterobacterias: "<10",
    levaduras: "<10",
    sAureus: "<10",
    analista: "ZORKA",
    liberado: false,
    liberadoPor: "NEREYDA",
    fechaLiberacion: "",
  };
}

function rowToForm(r: MicroRow): FormState {
  return {
    fechaAnalisis: r.fechaAnalisis?.slice(0, 10) || "",
    lote: r.lote || "",
    codigoMuestra: r.codigoMuestra || "",
    dilucion: r.dilucion || "SEGUNDA",
    rtaw: assayToDisplay(r.rtaw).replace("—", ""),
    mohos: assayToDisplay(r.mohos).replace("—", ""),
    cTotales: assayToDisplay(r.cTotales).replace("—", "") || "<10",
    eColi: assayToDisplay(r.eColi).replace("—", "") || "<10",
    enterobacterias: assayToDisplay(r.enterobacterias).replace("—", "") || "<10",
    levaduras: assayToDisplay(r.levaduras).replace("—", "") || "<10",
    sAureus: assayToDisplay(r.sAureus).replace("—", "") || "<10",
    analista: r.analista || "ZORKA",
    liberado: !!r.liberado,
    liberadoPor: r.liberadoPor || "NEREYDA",
    fechaLiberacion: r.fechaLiberacion?.slice(0, 10) || "",
  };
}

export default function TrozadaLimaRegistros() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");
  const [toast, setToast] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let data = loadRows();
    const looksWrong =
      data.length > 0 &&
      data.every((r) => /^N-\d/.test(r.parrilla || "") && !r.codigoMuestra && !r.dilucion);
    if (data.length === 0 || looksWrong) {
      const seed = seedForSlug("torta-trozada-lima");
      if (seed?.length) {
        data = seed;
        safeSetJSON(STORAGE_KEY, data);
      }
    }
    setRows(data);
    setReady(true);
    const keys = Array.from(new Set(data.map((r) => monthKey(r.fechaAnalisis)).filter(Boolean)))
      .sort()
      .reverse();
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
          (r.codigoMuestra || "").toLowerCase().includes(t) ||
          (r.dilucion || "").toLowerCase().includes(t) ||
          (r.analista || "").toLowerCase().includes(t)
      );
    }
    const dilOrder = (d?: string) => (d === "SEGUNDA" ? 0 : d === "TERCERA" ? 1 : 2);
    return [...list].sort((a, b) => {
      const d = (b.fechaAnalisis || "").localeCompare(a.fechaAnalisis || "");
      if (d) return d;
      const l = (a.lote || "").localeCompare(b.lote || "");
      if (l) return l;
      const c = (a.codigoMuestra || "").localeCompare(b.codigoMuestra || "", undefined, { numeric: true });
      if (c) return c;
      return dilOrder(a.dilucion) - dilOrder(b.dilucion);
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
    if (!form.lote.trim() && !form.codigoMuestra.trim()) {
      showToast("Indique lote o código de muestra");
      return;
    }
    setSaving(true);
    const now = new Date().toISOString();
    const nextRow: MicroRow = {
      id: editingId || makeId(),
      fechaAnalisis: form.fechaAnalisis,
      fechaProduccion: "",
      turno: "",
      parrilla: form.codigoMuestra.trim(),
      lote: form.lote.trim(),
      rtaw: assayFromInput(form.rtaw),
      mohos: assayFromInput(form.mohos),
      cTotales: assayFromInput(form.cTotales),
      eColi: assayFromInput(form.eColi),
      enterobacterias: assayFromInput(form.enterobacterias),
      levaduras: assayFromInput(form.levaduras),
      sAureus: assayFromInput(form.sAureus),
      analista: form.analista,
      liberado: form.liberado,
      liberadoPor: form.liberado ? form.liberadoPor || "NEREYDA" : "",
      fechaLiberacion: form.liberado ? form.fechaLiberacion || now.slice(0, 10) : "",
      observaciones: "",
      createdAt: now,
      codigoMuestra: form.codigoMuestra.trim(),
      dilucion: form.dilucion,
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

  let pairIdx = 0;
  let lastKey = "";
  const pairBg = (r: MicroRow) => {
    const k = `${r.lote}|${r.codigoMuestra}|${r.fechaAnalisis}`;
    if (k !== lastKey) {
      pairIdx += 1;
      lastKey = k;
    }
    return pairIdx % 2 === 0 ? "color-mix(in srgb, var(--md-primary) 4%, transparent)" : undefined;
  };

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
        <Beaker size={18} className="text-[var(--md-primary)] shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>Torta trozada Lima</h1>
          <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Lote · código de muestra · dilución 2ª/3ª · UFC</p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-medium shrink-0" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>
          <Plus size={16} /><span className="hidden sm:inline">Nuevo registro</span>
        </button>
      </header>

      <main className="max-w-[1500px] mx-auto px-3 sm:px-5 py-5">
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
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar lote, código A(1), dilución…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px] outline-none" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
          </div>
          <p className="text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>{month ? monthLabel(month) : "Todos"} · {filtered.length} fila{filtered.length === 1 ? "" : "s"}<span className="opacity-70"> · cada muestra: 2ª y 3ª dilución</span></p>
        </div>

        <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-[11.5px] border-collapse">
              <thead>
                <tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">F. ANÁLISIS</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">LOTE</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">CÓD. MUESTRA</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-center font-semibold whitespace-nowrap"># DILUCIÓN</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">RTAW</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">MOHOS</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">C.TOT</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">E.COLI</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">ENT.</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">LEV.</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-right font-semibold">S.AUR.</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">ANALISTA</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">LIBERADO</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold">LIB. POR</th>
                  <th className="border border-slate-200/80 px-1.5 py-2 text-left font-semibold whitespace-nowrap">F. LIBERAC.</th>
                  <th className="border border-slate-200/80 px-1 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={16} className="px-4 py-12 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>Sin registros. Use «Nuevo registro» (cada muestra: fila SEGUNDA + fila TERCERA).</td></tr>
                ) : (
                  filtered.map((r) => (
                    <tr key={r.id} style={{ color: "var(--md-on-surface)", background: pairBg(r) }}>
                      <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaAnalisis)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 font-medium tabular-nums">{r.lote || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 font-semibold whitespace-nowrap">{r.codigoMuestra || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-center">
                        <span className="inline-flex px-1.5 py-0.5 rounded text-[10.5px] font-semibold" style={{ background: r.dilucion === "SEGUNDA" ? "var(--md-primary-container)" : "var(--md-secondary-container)", color: r.dilucion === "SEGUNDA" ? "var(--md-on-primary-container)" : "var(--md-on-secondary-container)" }}>{r.dilucion || "—"}</span>
                      </td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.rtaw)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.mohos)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.cTotales)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.eColi)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.enterobacterias)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.levaduras)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.sAureus)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1">{r.analista || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1">{r.liberado ? (<span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium"><CheckCircle2 size={11} /> LIBERADO</span>) : (<span className="text-amber-700">PEND.</span>)}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1">{r.liberadoPor || "—"}</td>
                      <td className="border border-slate-200/80 px-1.5 py-1 whitespace-nowrap tabular-nums">{fmtDate(r.fechaLiberacion)}</td>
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

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45" onClick={() => setShowForm(false)}>
          <div className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border shadow-xl" style={{ background: "var(--md-surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b sticky top-0" style={{ background: "var(--md-surface-container-lowest)" }}>
              <h3 className="text-[15px] font-semibold">{editingId ? "Editar registro" : "Nuevo registro (una dilución)"}</h3>
              <button type="button" onClick={() => setShowForm(false)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)]" aria-label="Cerrar"><X size={18} /></button>
            </div>
            <div className="p-4 grid grid-cols-2 gap-3">
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>F. análisis</span><input type="date" value={form.fechaAnalisis} onChange={(e) => setForm((f) => ({ ...f, fechaAnalisis: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Lote</span><input value={form.lote} onChange={(e) => setForm((f) => ({ ...f, lote: e.target.value }))} placeholder="260910" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Código de muestra</span><input value={form.codigoMuestra} onChange={(e) => setForm((f) => ({ ...f, codigoMuestra: e.target.value }))} placeholder="A(1)" className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}># Dilución</span><select value={form.dilucion} onChange={(e) => setForm((f) => ({ ...f, dilucion: e.target.value as DilucionNivel }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }}><option value="SEGUNDA">SEGUNDA</option><option value="TERCERA">TERCERA</option></select></label>
              {(["rtaw", "mohos", "cTotales", "eColi", "enterobacterias", "levaduras", "sAureus"] as const).map((k) => (
                <label key={k} className="block"><span className="text-[12px] uppercase" style={{ color: "var(--md-on-surface-variant)" }}>{k}</span><input value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              ))}
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Analista</span><input value={form.analista} onChange={(e) => setForm((f) => ({ ...f, analista: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Liberado por</span><input value={form.liberadoPor} onChange={(e) => setForm((f) => ({ ...f, liberadoPor: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="block"><span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>F. liberación</span><input type="date" value={form.fechaLiberacion} onChange={(e) => setForm((f) => ({ ...f, fechaLiberacion: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: "var(--md-outline-variant)" }} /></label>
              <label className="flex items-center gap-2 mt-6"><input type="checkbox" checked={form.liberado} onChange={(e) => setForm((f) => ({ ...f, liberado: e.target.checked, fechaLiberacion: e.target.checked ? f.fechaLiberacion || new Date().toISOString().slice(0, 10) : "" }))} /><span className="text-[13px]">Liberado</span></label>
            </div>
            <p className="px-4 text-[12px] mb-2" style={{ color: "var(--md-on-surface-variant)" }}>Tip: registre dos filas por muestra (SEGUNDA y TERCERA), mismo lote y código.</p>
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
