"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Search, Trash2, Save, FlaskConical, X, Pencil } from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import type { MicroRow } from "@/lib/micro-types";
import { emptyAssay, makeId } from "@/lib/micro-types";

const STORAGE_KEY = "romex_micro_plaguicidas";

function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function seed(): MicroRow[] {
  const base = {
    fechaProduccion: "", turno: "" as const, parrilla: "", rtaw: emptyAssay(), mohos: emptyAssay(),
    cTotales: emptyAssay(), eColi: emptyAssay(), enterobacterias: emptyAssay(), levaduras: emptyAssay(),
    sAureus: emptyAssay(), analista: "", liberado: false, liberadoPor: "", fechaLiberacion: "", observaciones: "",
  };
  const rows = [
    { fecha: "2026-10-02", lote: "62260902", sacos: "", origen: "CONTRAMUESTRA" },
    { fecha: "2026-10-02", lote: "63260904", sacos: "", origen: "CONTRAMUESTRA" },
    { fecha: "2026-10-02", lote: "64260905", sacos: "400", origen: "CONTRAMUESTRA" },
    { fecha: "2026-10-02", lote: "65260907", sacos: "400", origen: "CONTRAMUESTRA" },
    { fecha: "2026-10-02", lote: "66260909", sacos: "400", origen: "CONTRAMUESTRA" },
    { fecha: "2026-10-02", lote: "67260910", sacos: "400", origen: "CONTRAMUESTRA" },
  ];
  return rows.map((r) => ({
    ...base, id: makeId(), fechaAnalisis: r.fecha, lote: r.lote, origen: r.origen, pesoMuestra: r.sacos, createdAt: new Date().toISOString(),
  }));
}

export default function PlaguicidasRegistros() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ fechaAnalisis: "", lote: "", sacos: "", origen: "CONTRAMUESTRA" });
  const [toast, setToast] = useState("");

  useEffect(() => {
    let data = safeGetJSON<MicroRow[]>(STORAGE_KEY, []);
    if (!Array.isArray(data) || data.length === 0) { data = seed(); safeSetJSON(STORAGE_KEY, data); }
    setRows(data); setReady(true);
  }, []);

  const persist = useCallback((next: MicroRow[]) => { safeSetJSON(STORAGE_KEY, next); setRows(next); }, []);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter((r) => (r.lote || "").toLowerCase().includes(t) || (r.origen || "").toLowerCase().includes(t));
  }, [rows, q]);

  const save = () => {
    if (!form.lote.trim()) { setToast("Indique el lote"); return; }
    const row: MicroRow = {
      id: editingId || makeId(), fechaAnalisis: form.fechaAnalisis, fechaProduccion: "", turno: "", parrilla: "", lote: form.lote.trim(),
      rtaw: emptyAssay(), mohos: emptyAssay(), cTotales: emptyAssay(), eColi: emptyAssay(), enterobacterias: emptyAssay(), levaduras: emptyAssay(), sAureus: emptyAssay(),
      analista: "", liberado: false, liberadoPor: "", fechaLiberacion: "", observaciones: "", createdAt: new Date().toISOString(), origen: form.origen, pesoMuestra: form.sacos,
    };
    if (editingId) persist(rows.map((r) => (r.id === editingId ? { ...row, id: r.id, createdAt: r.createdAt } : r)));
    else persist([...rows, row]);
    setShowForm(false); setToast("Guardado"); setTimeout(() => setToast(""), 2500);
  };

  if (!ready) return <div className="p-8 text-center">Cargando…</div>;

  return (
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header className="sticky top-0 z-20 h-[64px] flex items-center gap-3 px-4 border-b" style={{ background: "var(--md-surface-container-low)" }}>
        <Link href="/dashboard/microbiologia/registros" className="p-2 rounded-full"><ArrowLeft size={18} /></Link>
        <FlaskConical size={18} className="text-[var(--md-primary)]" />
        <div className="flex-1"><h1 className="text-[16px] font-medium">Plaguicidas en torta</h1><p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Muestreo · lote · sacos · origen</p></div>
        <button type="button" onClick={() => { setEditingId(null); setForm({ fechaAnalisis: new Date().toISOString().slice(0, 10), lote: "", sacos: "", origen: "CONTRAMUESTRA" }); setShowForm(true); }} className="h-9 px-3.5 rounded-full text-[13px] font-medium" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}><Plus size={16} className="inline" /> Nuevo</button>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-5">
        <div className="relative mb-4 max-w-md"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--md-on-surface-variant)" }} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar lote…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px]" /></div>
        <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)" }}>
          <table className="w-full text-[13px] border-collapse">
            <thead><tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}><th className="border px-3 py-2 text-left">F. MUESTREO</th><th className="border px-3 py-2 text-left">LOTE</th><th className="border px-3 py-2 text-right">SACOS</th><th className="border px-3 py-2 text-left">ORIGEN</th><th className="border px-2 py-2"></th></tr></thead>
            <tbody>{filtered.map((r) => (<tr key={r.id}><td className="border px-3 py-1.5">{fmtDate(r.fechaAnalisis)}</td><td className="border px-3 py-1.5 font-semibold">{r.lote}</td><td className="border px-3 py-1.5 text-right">{r.pesoMuestra || "—"}</td><td className="border px-3 py-1.5">{r.origen || "—"}</td><td className="border px-2 py-1.5"><button type="button" onClick={() => { setEditingId(r.id); setForm({ fechaAnalisis: r.fechaAnalisis?.slice(0, 10) || "", lote: r.lote, sacos: r.pesoMuestra || "", origen: r.origen || "" }); setShowForm(true); }} className="p-1"><Pencil size={14} /></button><button type="button" onClick={() => { if (confirm("¿Eliminar?")) persist(rows.filter((x) => x.id !== r.id)); }} className="p-1"><Trash2 size={14} style={{ color: "var(--md-error)" }} /></button></td></tr>))}</tbody>
          </table>
        </div>
      </main>
      {showForm && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45" onClick={() => setShowForm(false)}><div className="w-full max-w-md rounded-2xl border p-4" style={{ background: "var(--md-surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}><div className="flex justify-between mb-3"><h3 className="font-semibold">{editingId ? "Editar" : "Nuevo muestreo"}</h3><button type="button" onClick={() => setShowForm(false)}><X size={18} /></button></div><div className="grid gap-3"><label className="block text-[12px]">Fecha<input type="date" value={form.fechaAnalisis} onChange={(e) => setForm((f) => ({ ...f, fechaAnalisis: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border" /></label><label className="block text-[12px]">Lote<input value={form.lote} onChange={(e) => setForm((f) => ({ ...f, lote: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border" /></label><label className="block text-[12px]">Sacos<input value={form.sacos} onChange={(e) => setForm((f) => ({ ...f, sacos: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border" /></label><label className="block text-[12px]">Origen<input value={form.origen} onChange={(e) => setForm((f) => ({ ...f, origen: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border" /></label></div><button type="button" onClick={save} className="mt-4 h-10 px-5 rounded-full text-[13px] font-medium" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}><Save size={16} className="inline mr-1" />Guardar</button></div></div>)}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-[13px]" style={{ background: "var(--md-on-surface)", color: "var(--md-surface)" }}>{toast}</div>}
    </div>
  );
}
