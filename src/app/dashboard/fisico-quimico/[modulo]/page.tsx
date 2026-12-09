"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { useParams, notFound, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Save,
  FlaskConical,
  Beaker,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import { getFqModule } from "@/lib/fq-modules";
import {
  str,
  safeLower,
  makeFqId as makeId,
  nOrNull,
  sanitizePercent,
  calcGrasa,
  calcCeniza,
  fmt,
  fmtDate,
} from "@/lib/fq-utils";

interface Ensayo {
  id: string;
  fechaProduccion: string;
  turno: "I" | "II" | "";
  fechaAnalisis: string;
  lote: string;
  nParrilla: number | null;
  humedad: number | null;
  ph: number | null;
  grasa: number | null;
  ceniza: number | null;
  acidez: number | null;
  fineza: number | null;
  pesoMuestraGrasa: number | null;
  pesoInicialGrasa: number | null;
  pesoFinalGrasa: number | null;
  pesoInicialCeniza: number | null;
  pesoFinalCeniza: number | null;
  codigoTanque: string;
  origenGrano: string;
  prensa: number | null;
  analista: string;
  liberado: boolean;
  observaciones: string;
  createdAt: string;
}

type Vista = "lista" | "nuevo" | "ver";

function normalize(raw: unknown): Ensayo | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  return {
    id: str(r.id) || makeId(),
    fechaProduccion: str(r.fechaProduccion),
    turno: r.turno === "I" || r.turno === "II" ? r.turno : "",
    fechaAnalisis: str(r.fechaAnalisis),
    lote: str(r.lote),
    nParrilla: nOrNull(r.nParrilla),
    humedad: nOrNull(r.humedad),
    ph: nOrNull(r.ph),
    grasa: nOrNull(r.grasa),
    ceniza: nOrNull(r.ceniza),
    acidez: nOrNull(r.acidez),
    fineza: nOrNull(r.fineza),
    pesoMuestraGrasa: nOrNull(r.pesoMuestraGrasa),
    pesoInicialGrasa: nOrNull(r.pesoInicialGrasa),
    pesoFinalGrasa: nOrNull(r.pesoFinalGrasa),
    pesoInicialCeniza: nOrNull(r.pesoInicialCeniza),
    pesoFinalCeniza: nOrNull(r.pesoFinalCeniza),
    codigoTanque: str(r.codigoTanque),
    origenGrano: str(r.origenGrano),
    prensa: nOrNull(r.prensa),
    analista: str(r.analista),
    liberado: Boolean(r.liberado),
    observaciones: str(r.observaciones),
    createdAt: str(r.createdAt) || new Date().toISOString(),
  };
}

function loadList(key: string): Ensayo[] {
  const data = safeGetJSON<unknown>(key, []);
  if (!Array.isArray(data) || data.length === 0) return [];
  const out: Ensayo[] = [];
  for (const item of data) {
    const n = normalize(item);
    if (n) out.push(n);
  }
  return out;
}

function emptyForm() {
  return {
    fechaProduccion: "",
    turno: "I" as "I" | "II" | "",
    fechaAnalisis: "",
    lote: "",
    nParrilla: null as number | null,
    humedad: null as number | null,
    ph: null as number | null,
    acidez: null as number | null,
    fineza: null as number | null,
    pesoMuestraGrasa: null as number | null,
    pesoInicialGrasa: null as number | null,
    pesoFinalGrasa: null as number | null,
    pesoInicialCeniza: null as number | null,
    pesoFinalCeniza: null as number | null,
    codigoTanque: "",
    origenGrano: "",
    prensa: null as number | null,
    analista: "SOLANGE",
    liberado: false,
    observaciones: "",
  };
}

const inputCls =
  "w-full h-10 px-3 rounded-xl border border-slate-200/90 bg-white text-[13.5px] text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-medium text-slate-600 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function SpecialModuleRedirect({ slug }: { slug: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/dashboard/fisico-quimico/${slug}`);
  }, [router, slug]);
  return (
    <div className="min-h-screen flex items-center justify-center text-[13px] text-slate-500">
      Redirigiendo al módulo…
    </div>
  );
}

function Kpi({ label, value, accent }: { label: string; value: string | number; accent?: "emerald" | "amber" }) {
  const color = accent === "emerald" ? "text-emerald-700" : accent === "amber" ? "text-amber-700" : "text-slate-900";
  return (
    <div className="p-3 rounded-xl border border-slate-200/80 bg-white">
      <p className={`text-[20px] font-semibold leading-none ${color}`}>{value}</p>
      <p className="text-[11px] text-slate-500 mt-0.5">{label}</p>
    </div>
  );
}

function Th({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <th
      className={`px-2.5 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 whitespace-nowrap border-b border-slate-200 bg-slate-50/95 sticky top-0 z-[1] ${className}`}
    >
      {children}
    </th>
  );
}

function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <td className={`px-2.5 py-1.5 text-[12.5px] text-slate-800 whitespace-nowrap border-b border-slate-100 ${className}`}>
      {children}
    </td>
  );
}

export default function FqModuloPage() {
  const params = useParams();
  const slug = String(params?.modulo || "");
  const mod = getFqModule(slug);

  const [list, setList] = useState<Ensayo[]>([]);
  const [ready, setReady] = useState(false);
  const [vista, setVista] = useState<Vista>("lista");
  const [selected, setSelected] = useState<Ensayo | null>(null);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const storageKey = mod?.storageKey ?? "";
  const fields = mod?.fields;

  useEffect(() => {
    if (!storageKey) return;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      setList(loadList(storageKey));
      setReady(true);
    };
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(run, { timeout: 200 });
    } else {
      timeoutId = setTimeout(run, 0);
    }
    return () => {
      cancelled = true;
      if (idleId != null && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
      if (timeoutId != null) clearTimeout(timeoutId);
    };
  }, [storageKey]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setQ(qInput), 120);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [qInput]);

  const hasData = list.length > 0;

  const filtered = useMemo(() => {
    if (!q) return list;
    const s = q.toLowerCase();
    return list.filter(
      (e) =>
        safeLower(e.lote).includes(s) ||
        safeLower(e.analista).includes(s) ||
        safeLower(e.codigoTanque).includes(s) ||
        safeLower(e.origenGrano).includes(s)
    );
  }, [list, q]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const la = a.lote || a.codigoTanque || "";
      const lb = b.lote || b.codigoTanque || "";
      const byLot = la.localeCompare(lb, undefined, { numeric: true });
      if (byLot !== 0) return byLot;
      const pa = a.nParrilla ?? 9999;
      const pb = b.nParrilla ?? 9999;
      if (pa !== pb) return pa - pb;
      return a.fechaAnalisis.localeCompare(b.fechaAnalisis);
    });
  }, [filtered]);

  const lotAvgs = useMemo(() => {
    const map = new Map<string, { h: number[]; ph: number[] }>();
    for (const e of list) {
      const k = e.lote || e.codigoTanque || e.id;
      if (!map.has(k)) map.set(k, { h: [], ph: [] });
      const g = map.get(k)!;
      if (e.humedad != null) g.h.push(e.humedad);
      if (e.ph != null) g.ph.push(e.ph);
    }
    const out = new Map<string, { avgH: number | null; avgPh: number | null }>();
    map.forEach((g, k) => {
      out.set(k, {
        avgH: g.h.length ? g.h.reduce((a, b) => a + b, 0) / g.h.length : null,
        avgPh: g.ph.length ? g.ph.reduce((a, b) => a + b, 0) / g.ph.length : null,
      });
    });
    return out;
  }, [list]);

  const stats = useMemo(() => {
    const total = list.length;
    let liberados = 0;
    let sumH = 0, nH = 0;
    for (const e of list) {
      if (e.liberado) liberados++;
      if (e.humedad != null) { sumH += e.humedad; nH++; }
    }
    return { total, liberados, pendientes: total - liberados, avgH: nH ? sumH / nH : null };
  }, [list]);

  const setF = useCallback(<K extends keyof ReturnType<typeof emptyForm>>(key: K, value: ReturnType<typeof emptyForm>[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const grasaCalc = useMemo(
    () => calcGrasa(form.pesoMuestraGrasa, form.pesoInicialGrasa, form.pesoFinalGrasa),
    [form.pesoMuestraGrasa, form.pesoInicialGrasa, form.pesoFinalGrasa]
  );
  const cenizaCalc = useMemo(
    () => calcCeniza(form.pesoInicialCeniza, form.pesoFinalCeniza),
    [form.pesoInicialCeniza, form.pesoFinalCeniza]
  );

  const resetForm = useCallback(() => { setForm(emptyForm()); setSaveError(""); }, []);
  const goNuevo = useCallback(() => { resetForm(); setVista("nuevo"); }, [resetForm]);

  const handleSave = (ev: FormEvent) => {
    ev.preventDefault();
    if (!form.fechaAnalisis || (!form.lote.trim() && !form.codigoTanque.trim())) {
      setSaveError("Completa fecha de análisis y lote (o código de tanque/muestra).");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const nuevo: Ensayo = {
        id: makeId(),
        fechaProduccion: form.fechaProduccion,
        turno: form.turno,
        fechaAnalisis: form.fechaAnalisis,
        lote: form.lote.trim().slice(0, 64),
        nParrilla: form.nParrilla,
        humedad: sanitizePercent(form.humedad, 100),
        ph: form.ph != null && form.ph >= 0 && form.ph <= 14 ? form.ph : null,
        grasa: fields?.grasa ? grasaCalc : null,
        ceniza: fields?.ceniza ? cenizaCalc : null,
        acidez: sanitizePercent(form.acidez, 100),
        fineza: sanitizePercent(form.fineza, 100),
        pesoMuestraGrasa: form.pesoMuestraGrasa,
        pesoInicialGrasa: form.pesoInicialGrasa,
        pesoFinalGrasa: form.pesoFinalGrasa,
        pesoInicialCeniza: form.pesoInicialCeniza,
        pesoFinalCeniza: form.pesoFinalCeniza,
        codigoTanque: form.codigoTanque.trim().slice(0, 64),
        origenGrano: form.origenGrano.trim().slice(0, 120),
        prensa: form.prensa,
        analista: form.analista.trim().slice(0, 80) || "\u2014",
        liberado: form.liberado,
        observaciones: form.observaciones.trim().slice(0, 2000),
        createdAt: new Date().toISOString(),
      };
      const next = [nuevo, ...list];
      const res = safeSetJSON(storageKey, next);
      if (!res.ok) { setSaveError(res.error || "No se pudo guardar"); return; }
      setList(next);
      resetForm();
      setVista("lista");
    } catch {
      setSaveError("Error inesperado al guardar.");
    } finally {
      setSaving(false);
    }
  };

  const toggleLiberado = useCallback((id: string) => {
    setList((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, liberado: !e.liberado } : e));
      const res = safeSetJSON(storageKey, next);
      if (!res.ok) { alert(res.error || "No se pudo actualizar"); return prev; }
      setSelected((sel) => (sel && sel.id === id ? { ...sel, liberado: !sel.liberado } : sel));
      return next;
    });
  }, [storageKey]);

  const handleDelete = useCallback((id: string) => {
    if (!confirm("\u00bfEliminar este registro?")) return;
    setList((prev) => {
      const next = prev.filter((e) => e.id !== id);
      const res = safeSetJSON(storageKey, next);
      if (!res.ok) { alert(res.error || "No se pudo eliminar"); return prev; }
      setSelected((sel) => {
        if (sel && sel.id === id) { setVista("lista"); return null; }
        return sel;
      });
      return next;
    });
  }, [storageKey]);

  const onView = useCallback((e: Ensayo) => { setSelected(e); setVista("ver"); }, []);

  if (!mod) { notFound(); return null; }
  if (mod.kind === "special") return <SpecialModuleRedirect slug={slug} />;

  let prevLotKey = "";

  return (
    <DashboardShell>
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header className="sticky top-0 z-20 h-[64px] flex items-center gap-2.5 px-4 sm:px-6 border-b" style={{ background: "var(--md-surface-container-low)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
        <Link href="/dashboard/fisico-quimico" className="p-2 rounded-full hover:bg-[var(--md-surface-container)] shrink-0" aria-label="Hub">
          <ArrowLeft size={18} />
        </Link>
        <FlaskConical size={18} className="text-blue-600 shrink-0" />
        <div className="min-w-0">
          <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>{mod.title}</h1>
        </div>
        <span className="hidden sm:inline text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium shrink-0">{mod.codigo}</span>
        {vista === "lista" && (
          <button type="button" onClick={goNuevo} className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium shrink-0">
            <Plus size={15} /> Nuevo
          </button>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-4">
        {vista === "lista" && (
          <>
            {hasData && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3">
                <Kpi label="Total" value={stats.total} />
                {fields?.liberado && <Kpi label="Liberados" value={stats.liberados} accent="emerald" />}
                {fields?.liberado && <Kpi label="Pendientes" value={stats.pendientes} accent="amber" />}
                {fields?.humedad && <Kpi label="Prom. humedad" value={stats.avgH != null ? `${stats.avgH.toFixed(2)}%` : "\u2014"} />}
              </div>
            )}

            {hasData && (
              <div className="relative mb-3">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Buscar lote, tanque, analista\u2026" className={`${inputCls} pl-9`} autoComplete="off" />
              </div>
            )}

            {!ready ? (
              <div className="py-20 text-center text-[13px] text-slate-400">Cargando\u2026</div>
            ) : sorted.length === 0 ? (
              <div className="flex flex-col items-center py-14 px-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mb-4"><Beaker size={26} /></div>
                <p className="text-[15px] font-medium text-slate-800 mb-1">Sin registros en {mod.title}</p>
                <p className="text-[13px] text-slate-500 mb-6 text-center max-w-sm">{mod.description}</p>
                <button type="button" onClick={goNuevo} className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[14px] font-medium">
                  <Plus size={16} /> Nuevo registro
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
                <div className="overflow-x-auto max-h-[calc(100vh-220px)]">
                  <table className="w-full min-w-[860px] border-collapse">
                    <thead>
                      <tr>
                        <Th>Lote</Th>
                        {fields?.parrilla && <Th className="text-center">Parrilla</Th>}
                        <Th>F. producción</Th>
                        <Th className="text-center">Turno</Th>
                        <Th>F. análisis</Th>
                        {fields?.humedad && <Th className="text-right">% Humedad</Th>}
                        {fields?.humedad && <Th className="text-right">Prom. H</Th>}
                        {fields?.ph && <Th className="text-right">pH</Th>}
                        {fields?.ph && <Th className="text-right">Prom. pH</Th>}
                        {fields?.grasa && <Th className="text-right">% Grasa</Th>}
                        {fields?.ceniza && <Th className="text-right">% Ceniza</Th>}
                        {fields?.acidez && <Th className="text-right">% Acidez</Th>}
                        {fields?.fineza && <Th className="text-right">% Fineza</Th>}
                        {fields?.tanque && <Th>Tanque</Th>}
                        {fields?.prensa && <Th className="text-center">Prensa</Th>}
                        {fields?.origen && <Th>Origen</Th>}
                        <Th>Analista</Th>
                        {fields?.liberado && <Th className="text-center">Estado</Th>}
                        <Th className="text-right">Acciones</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map((e) => {
                        const lotKey = e.lote || e.codigoTanque || e.id;
                        const isFirstOfLot = lotKey !== prevLotKey;
                        prevLotKey = lotKey;
                        const av = lotAvgs.get(lotKey);
                        return (
                          <tr key={e.id} className={`hover:bg-blue-50/40 ${isFirstOfLot ? "border-t-2 border-t-slate-200" : ""}`}>
                            <Td className="font-semibold font-mono text-[12px]">{isFirstOfLot ? lotKey || "\u2014" : ""}</Td>
                            {fields?.parrilla && <Td className="text-center tabular-nums">{e.nParrilla ?? "\u2014"}</Td>}
                            <Td className="tabular-nums text-slate-600">{fmtDate(e.fechaProduccion) || "\u2014"}</Td>
                            <Td className="text-center">{e.turno ? `T${e.turno}` : "\u2014"}</Td>
                            <Td className="tabular-nums text-slate-600">{fmtDate(e.fechaAnalisis) || "\u2014"}</Td>
                            {fields?.humedad && <Td className="text-right tabular-nums font-medium">{e.humedad != null ? fmt(e.humedad) : "\u2014"}</Td>}
                            {fields?.humedad && <Td className="text-right tabular-nums text-slate-500">{isFirstOfLot && av?.avgH != null ? fmt(av.avgH) : ""}</Td>}
                            {fields?.ph && <Td className="text-right tabular-nums font-medium">{e.ph != null ? fmt(e.ph) : "\u2014"}</Td>}
                            {fields?.ph && <Td className="text-right tabular-nums text-slate-500">{isFirstOfLot && av?.avgPh != null ? fmt(av.avgPh) : ""}</Td>}
                            {fields?.grasa && <Td className="text-right tabular-nums">{e.grasa != null ? fmt(e.grasa) : "\u2014"}</Td>}
                            {fields?.ceniza && <Td className="text-right tabular-nums">{e.ceniza != null ? fmt(e.ceniza) : "\u2014"}</Td>}
                            {fields?.acidez && <Td className="text-right tabular-nums">{e.acidez != null ? fmt(e.acidez) : "\u2014"}</Td>}
                            {fields?.fineza && <Td className="text-right tabular-nums">{e.fineza != null ? fmt(e.fineza) : "\u2014"}</Td>}
                            {fields?.tanque && <Td className="font-mono text-[12px]">{e.codigoTanque || "\u2014"}</Td>}
                            {fields?.prensa && <Td className="text-center">{e.prensa ?? "\u2014"}</Td>}
                            {fields?.origen && <Td className="max-w-[120px] truncate">{e.origenGrano || "\u2014"}</Td>}
                            <Td className="text-slate-600">{e.analista || "\u2014"}</Td>
                            {fields?.liberado && (
                              <Td className="text-center">
                                {e.liberado ? (
                                  <span className="inline-flex items-center gap-0.5 text-[11px] text-emerald-700 font-medium"><CheckCircle2 size={12} /> Liberado</span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-700 font-medium"><XCircle size={12} /> Pendiente</span>
                                )}
                              </Td>
                            )}
                            <Td className="text-right">
                              <div className="inline-flex items-center gap-0.5">
                                {fields?.liberado && (
                                  <button type="button" onClick={() => toggleLiberado(e.id)} className="p-1.5 rounded-lg text-slate-400 hover:bg-emerald-50 hover:text-emerald-600" title={e.liberado ? "Anular liberación" : "Liberar"}>
                                    {e.liberado ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                                  </button>
                                )}
                                <button type="button" onClick={() => onView(e)} className="p-1.5 rounded-lg text-slate-400 hover:bg-blue-50 hover:text-blue-600" title="Ver detalle"><Eye size={14} /></button>
                                <button type="button" onClick={() => handleDelete(e.id)} className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500" title="Eliminar"><Trash2 size={14} /></button>
                              </div>
                            </Td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="px-3 py-2 border-t border-slate-100 text-[11.5px] text-slate-500 flex justify-between">
                  <span>{sorted.length} fila{sorted.length !== 1 ? "s" : ""}{q ? " (filtradas)" : ""}</span>
                  <span>Orden: lote \u2192 parrilla \u00b7 promedios por lote en 1\u00aa fila del grupo</span>
                </div>
              </div>
            )}
          </>
        )}

        {vista === "nuevo" && (
          <form onSubmit={handleSave} className="space-y-5 max-w-2xl">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setVista("lista")} className="p-2 rounded-full hover:bg-slate-100"><ArrowLeft size={18} /></button>
              <h2 className="text-[18px] font-medium">Nuevo registro \u2014 {mod.title}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Fecha producción"><input type="date" value={form.fechaProduccion} onChange={(e) => setF("fechaProduccion", e.target.value)} className={inputCls} /></Field>
              <Field label="Turno">
                <select value={form.turno} onChange={(e) => setF("turno", e.target.value as "I" | "II" | "")} className={inputCls}>
                  <option value="I">Turno I</option><option value="II">Turno II</option><option value="">\u2014</option>
                </select>
              </Field>
              <Field label="Fecha análisis *"><input type="date" required value={form.fechaAnalisis} onChange={(e) => setF("fechaAnalisis", e.target.value)} className={inputCls} /></Field>
              <Field label="Lote *"><input value={form.lote} onChange={(e) => setF("lote", e.target.value)} className={inputCls} placeholder="Ej. 01260102" required={!fields?.tanque} /></Field>
              {fields?.parrilla && <Field label="N\u00b0 parrilla"><input type="number" min={1} max={99} value={form.nParrilla ?? ""} onChange={(e) => setF("nParrilla", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>}
              {fields?.tanque && <Field label="C\u00f3digo tanque / muestra"><input value={form.codigoTanque} onChange={(e) => setF("codigoTanque", e.target.value)} className={inputCls} /></Field>}
              {fields?.humedad && <Field label="% Humedad"><input type="number" step="0.01" value={form.humedad ?? ""} onChange={(e) => setF("humedad", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>}
              {fields?.ph && <Field label="pH"><input type="number" step="0.01" min={0} max={14} value={form.ph ?? ""} onChange={(e) => setF("ph", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>}
              {fields?.acidez && <Field label="% Acidez"><input type="number" step="0.01" value={form.acidez ?? ""} onChange={(e) => setF("acidez", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>}
              {fields?.fineza && <Field label="% Fineza"><input type="number" step="0.01" value={form.fineza ?? ""} onChange={(e) => setF("fineza", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>}
              {fields?.grasa && (
                <>
                  <Field label="Peso muestra (grasa)"><input type="number" step="0.001" value={form.pesoMuestraGrasa ?? ""} onChange={(e) => setF("pesoMuestraGrasa", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>
                  <Field label="Peso inicial (grasa)"><input type="number" step="0.001" value={form.pesoInicialGrasa ?? ""} onChange={(e) => setF("pesoInicialGrasa", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>
                  <Field label="Peso final (grasa)"><input type="number" step="0.001" value={form.pesoFinalGrasa ?? ""} onChange={(e) => setF("pesoFinalGrasa", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>
                  <Field label="% Grasa (calculado)"><input readOnly value={grasaCalc != null ? fmt(grasaCalc) : "\u2014"} className={`${inputCls} bg-slate-50`} /></Field>
                </>
              )}
              {fields?.ceniza && (
                <>
                  <Field label="Peso inicial (ceniza)"><input type="number" step="0.001" value={form.pesoInicialCeniza ?? ""} onChange={(e) => setF("pesoInicialCeniza", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>
                  <Field label="Peso final (ceniza)"><input type="number" step="0.001" value={form.pesoFinalCeniza ?? ""} onChange={(e) => setF("pesoFinalCeniza", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>
                  <Field label="% Ceniza (calculado)"><input readOnly value={cenizaCalc != null ? fmt(cenizaCalc) : "\u2014"} className={`${inputCls} bg-slate-50`} /></Field>
                </>
              )}
              {fields?.prensa && <Field label="Prensa"><input type="number" min={1} max={10} value={form.prensa ?? ""} onChange={(e) => setF("prensa", e.target.value === "" ? null : Number(e.target.value))} className={inputCls} /></Field>}
              {fields?.origen && <Field label="Origen grano"><input value={form.origenGrano} onChange={(e) => setF("origenGrano", e.target.value)} className={inputCls} /></Field>}
              <Field label="Analista"><input value={form.analista} onChange={(e) => setF("analista", e.target.value)} className={inputCls} /></Field>
              {fields?.liberado && (
                <div className="flex items-end">
                  <label className="inline-flex items-center gap-2 text-[13px] h-10">
                    <input type="checkbox" checked={form.liberado} onChange={(e) => setF("liberado", e.target.checked)} className="rounded" /> Liberado
                  </label>
                </div>
              )}
            </div>
            <Field label="Observaciones"><textarea value={form.observaciones} onChange={(e) => setF("observaciones", e.target.value)} rows={3} className={`${inputCls} h-auto py-2`} /></Field>
            {saveError && <p className="text-[13px] text-red-600">{saveError}</p>}
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-blue-600 text-white text-[13.5px] font-medium disabled:opacity-60">
                <Save size={15} /> {saving ? "Guardando\u2026" : "Guardar"}
              </button>
              <button type="button" onClick={() => setVista("lista")} className="h-10 px-4 rounded-full border border-slate-200 text-[13.5px]">Cancelar</button>
            </div>
          </form>
        )}

        {vista === "ver" && selected && (
          <div className="space-y-5 max-w-2xl">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setVista("lista")} className="p-2 rounded-full hover:bg-slate-100"><ArrowLeft size={18} /></button>
              <h2 className="text-[18px] font-medium font-mono">{selected.lote || selected.codigoTanque || "Registro"}</h2>
              {fields?.liberado && (selected.liberado ? (
                <span className="text-[12px] text-emerald-700 font-medium inline-flex items-center gap-1"><CheckCircle2 size={14} /> Liberado</span>
              ) : (
                <span className="text-[12px] text-amber-700 font-medium inline-flex items-center gap-1"><XCircle size={14} /> Pendiente</span>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[13px] p-4 rounded-xl border border-slate-200 bg-white">
              <div><span className="text-slate-500">F. producción</span><br />{fmtDate(selected.fechaProduccion) || "\u2014"}{selected.turno ? ` \u00b7 T${selected.turno}` : ""}</div>
              <div><span className="text-slate-500">F. análisis</span><br />{fmtDate(selected.fechaAnalisis) || "\u2014"}</div>
              {fields?.parrilla && <div><span className="text-slate-500">Parrilla</span><br />{selected.nParrilla ?? "\u2014"}</div>}
              {fields?.humedad && <div><span className="text-slate-500">% Humedad</span><br />{selected.humedad != null ? fmt(selected.humedad) : "\u2014"}</div>}
              {fields?.ph && <div><span className="text-slate-500">pH</span><br />{selected.ph != null ? fmt(selected.ph) : "\u2014"}</div>}
              {fields?.grasa && <div><span className="text-slate-500">% Grasa</span><br />{selected.grasa != null ? fmt(selected.grasa) : "\u2014"}</div>}
              {fields?.ceniza && <div><span className="text-slate-500">% Ceniza</span><br />{selected.ceniza != null ? fmt(selected.ceniza) : "\u2014"}</div>}
              {fields?.acidez && <div><span className="text-slate-500">% Acidez</span><br />{selected.acidez != null ? fmt(selected.acidez) : "\u2014"}</div>}
              {fields?.fineza && <div><span className="text-slate-500">% Fineza</span><br />{selected.fineza != null ? fmt(selected.fineza) : "\u2014"}</div>}
              {fields?.tanque && <div><span className="text-slate-500">Tanque</span><br />{selected.codigoTanque || "\u2014"}</div>}
              {fields?.prensa && <div><span className="text-slate-500">Prensa</span><br />{selected.prensa ?? "\u2014"}</div>}
              {fields?.origen && <div><span className="text-slate-500">Origen</span><br />{selected.origenGrano || "\u2014"}</div>}
              <div><span className="text-slate-500">Analista</span><br />{selected.analista || "\u2014"}</div>
            </div>
            {selected.observaciones && <p className="text-[13.5px] text-slate-700 whitespace-pre-wrap p-3 rounded-xl bg-slate-50 border border-slate-100">{selected.observaciones}</p>}
            <div className="flex gap-2">
              {fields?.liberado && (
                <button type="button" onClick={() => toggleLiberado(selected.id)} className="h-10 px-4 rounded-full border border-slate-200 text-[13px]">
                  {selected.liberado ? "Anular liberación" : "Liberar"}
                </button>
              )}
              <button type="button" onClick={() => handleDelete(selected.id)} className="h-10 px-4 rounded-full text-[13px] text-red-600 border border-red-200">Eliminar</button>
            </div>
          </div>
        )}
      </main>
    </div>
    </DashboardShell>
  );
}
