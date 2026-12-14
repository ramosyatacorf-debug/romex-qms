"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Search, Trash2, Save, Beaker, X, Pencil, BarChart3 } from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import type { DilucionNivel, MicroRow } from "@/lib/micro-types";
import { assayFromInput, assayToDisplay, emptyAssay, makeId } from "@/lib/micro-types";
import MicroChartPanel from "@/components/MicroChartPanel";

const STORAGE_KEY = "romex_micro_recuperaciones";

function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function seed(): MicroRow[] {
  const lib = {
    fechaProduccion: "", turno: "" as const, lote: "",
    cTotales: { kind: "lt" as const, value: 10 }, eColi: { kind: "lt" as const, value: 10 },
    enterobacterias: { kind: "lt" as const, value: 10 }, levaduras: { kind: "lt" as const, value: 10 },
    sAureus: { kind: "lt" as const, value: 10 }, analista: "ZORKA", liberado: true, liberadoPor: "NEREYDA",
    fechaLiberacion: "2026-08-20", observaciones: "",
  };
  const dil: Array<{ d: DilucionNivel; r: number }> = [
    { d: "SEGUNDA", r: 40000 }, { d: "SEGUNDA", r: 32000 }, { d: "TERCERA", r: 83000 }, { d: "TERCERA", r: 90000 },
    { d: "CUARTA", r: 50000 }, { d: "CUARTA", r: 120000 }, { d: "QUINTA", r: 0 }, { d: "QUINTA", r: 100000 },
    { d: "SEXTA", r: 0 }, { d: "SEXTA", r: 0 },
  ];
  return dil.map((x, i) => ({
    ...lib, id: makeId(), fechaAnalisis: "2026-08-15", parrilla: i === 0 ? "POLVILLO DEL PISO" : "",
    dilucion: x.d, rtaw: { kind: "number" as const, value: x.r }, mohos: emptyAssay(), createdAt: new Date().toISOString(),
  }));
}

export default function RecuperacionesRegistros() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [showChart, setShowChart] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ fechaAnalisis: "", parrilla: "", dilucion: "SEGUNDA" as DilucionNivel, rtaw: "", mohos: "0", analista: "ZORKA" });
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
    return rows.filter((r) => (r.parrilla || "").toLowerCase().includes(t) || (r.dilucion || "").toLowerCase().includes(t));
  }, [rows, q]);

  const save = () => {
    const row: MicroRow = {
      id: editingId || makeId(), fechaAnalisis: form.fechaAnalisis, fechaProduccion: "", turno: "", parrilla: form.parrilla, lote: form.parrilla || "RECUP",
      rtaw: assayFromInput(form.rtaw), mohos: assayFromInput(form.mohos),
      cTotales: { kind: "lt", value: 10 }, eColi: { kind: "lt", value: 10 }, enterobacterias: { kind: "lt", value: 10 }, levaduras: { kind: "lt", value: 10 }, sAureus: { kind: "lt", value: 10 },
      analista: form.analista, liberado: true, liberadoPor: "NEREYDA", fechaLiberacion: form.fechaAnalisis, observaciones: "", createdAt: new Date().toISOString(), dilucion: form.dilucion,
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
        <Beaker size={18} className="text-[var(--md-primary)]" />
        <div className="flex-1 min-w-0"><h1 className="text-[16px] font-medium">Recuperaciones</h1><p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Diluciones 2ª–6ª · ambientes</p></div>
        <button type="button" onClick={() => setShowChart(true)} className="h-9 px-3 rounded-full text-[13px] border"><BarChart3 size={16} className="inline" /> Gráfico</button>
        <button type="button" onClick={() => { setEditingId(null); setForm({ fechaAnalisis: new Date().toISOString().slice(0, 10), parrilla: "", dilucion: "SEGUNDA", rtaw: "", mohos: "0", analista: "ZORKA" }); setShowForm(true); }} className="h-9 px-3.5 rounded-full text-[13px] font-medium" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}><Plus size={16} className="inline" /> Nuevo</button>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-5">
        <div className="relative mb-4 max-w-md"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--md-on-surface-variant)" }} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar muestra / dilución…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px]" /></div>
        <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)" }}>
          <div className="overflow-x-auto"><table className="w-full text-[12px] border-collapse">
            <thead><tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}><th className="border px-2 py-2 text-left">F. ANÁLISIS</th><th className="border px-2 py-2 text-left">MUESTRA</th><th className="border px-2 py-2 text-center"># DILUCIÓN</th><th className="border px-2 py-2 text-right">RTAW</th><th className="border px-2 py-2 text-right">MOHOS</th><th className="border px-2 py-2 text-left">ANALISTA</th><th className="border px-2 py-2 text-left">LIBERADO</th><th className="border px-1 py-2"></th></tr></thead>
            <tbody>{filtered.map((r) => (<tr key={r.id}><td className="border px-2 py-1">{fmtDate(r.fechaAnalisis)}</td><td className="border px-2 py-1 font-medium">{r.parrilla || "—"}</td><td className="border px-2 py-1 text-center"><span className="px-1.5 py-0.5 rounded text-[10px] font-semibold" style={{ background: "var(--md-secondary-container)" }}>{r.dilucion || "—"}</span></td><td className="border px-2 py-1 text-right">{assayToDisplay(r.rtaw)}</td><td className="border px-2 py-1 text-right">{assayToDisplay(r.mohos)}</td><td className="border px-2 py-1">{r.analista}</td><td className="border px-2 py-1">{r.liberado ? "LIBERADO" : "PEND."}</td><td className="border px-1 py-1"><button type="button" className="p-1" onClick={() => { setEditingId(r.id); setForm({ fechaAnalisis: r.fechaAnalisis?.slice(0,10)||"", parrilla: r.parrilla, dilucion: (r.dilucion as DilucionNivel)||"SEGUNDA", rtaw: assayToDisplay(r.rtaw).replace("—",""), mohos: assayToDisplay(r.mohos).replace("—","")||"0", analista: r.analista }); setShowForm(true); }}><Pencil size={14} /></button><button type="button" className="p-1" onClick={() => { if (confirm("¿Eliminar?")) persist(rows.filter((x) => x.id !== r.id)); }}><Trash2 size={14} style={{ color: "var(--md-error)" }} /></button></td></tr>))}</tbody>
          </table></div>
        </div>
      </main>
      <MicroChartPanel open={showChart} onClose={() => setShowChart(false)} title="Recuperaciones · RTAW / Mohos" rows={rows} modes={["range", "month"]} defaultMode="month" xKey="fecha" defaultType="bar" />
      {showForm && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45" onClick={() => setShowForm(false)}><div className="w-full max-w-md rounded-2xl border p-4" style={{ background: "var(--md-surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}><div className="flex justify-between mb-3"><h3 className="font-semibold">{editingId ? "Editar" : "Nuevo"}</h3><button type="button" onClick={() => setShowForm(false)}><X size={18} /></button></div><div className="grid grid-cols-2 gap-3"><label className="block text-[12px]">Fecha<input type="date" value={form.fechaAnalisis} onChange={(e) => setForm((f) => ({ ...f, fechaAnalisis: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border" /></label><label className="block text-[12px]">Dilución<select value={form.dilucion} onChange={(e) => setForm((f) => ({ ...f, dilucion: e.target.value as DilucionNivel }))} className="mt-1 w-full h-10 px-3 rounded-xl border"><option>SEGUNDA</option><option>TERCERA</option><option>CUARTA</option><option>QUINTA</option><option>SEXTA</option></select></label><label className="block text-[12px] col-span-2">Muestra<input value={form.parrilla} onChange={(e) => setForm((f) => ({ ...f, parrilla: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border" /></label><label className="block text-[12px]">RTAW<input value={form.rtaw} onChange={(e) => setForm((f) => ({ ...f, rtaw: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border" /></label><label className="block text-[12px]">Mohos<input value={form.mohos} onChange={(e) => setForm((f) => ({ ...f, mohos: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl border" /></label></div><button type="button" onClick={save} className="mt-4 h-10 px-5 rounded-full text-[13px] font-medium" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}><Save size={16} className="inline mr-1" />Guardar</button></div></div>)}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-[13px]" style={{ background: "var(--md-on-surface)", color: "var(--md-surface)" }}>{toast}</div>}
    </div>
  );
}
