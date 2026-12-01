use client;

import { useCallback, useEffect, useMemo, useRef, useState, memo } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Save,
  Gauge,
  Disc3,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";

type PrensaN = 1 | 2 | 3;

interface RegistroPrensa {
  id: string;
  fechaProd: string;
  fechaAnalisis: string;
  operario: string;
  codigoMuestra: string;
  bigbag: string;
  prensa: PrensaN;
  humedad: number | null;
  ph: number | null;
  grasa: number | null;
  pesoMuestra: number | null;
  pesoInicialGrasa: number | null;
  pesoFinalGrasa: number | null;
  ceniza: number | null;
  pesoInicialCeniza: number | null;
  pesoFinalCeniza: number | null;
  presion: number | null;
  bar: number | null;
  tiempo: string;
  origen: string;
  analista: string;
  liberado: boolean;
  observaciones: string;
  createdAt: string;
}

type Vista = "lista" | "nuevo" | "ver";

const STORAGE_KEY = "romex_registro_prensas";
const PRENSAS: PrensaN[] = [1, 2, 3];
const TIEMPOS_COMUNES = ["19+2", "20+2", "21+2", "22+2", "23+2"];

function str(v: unknown): string {
  return typeof v === "string" ? v : v == null ? "" : String(v);
}
function safeLower(v: unknown): string {
  return str(v).toLowerCase();
}
function makeId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* ignore */
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
function nOrNull(v: unknown): number | null {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}
function num(v: string): number | null {
  if (!v) return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
function sanitizePercent(v: number | null, maxAbs = 100): number | null {
  if (v == null || !Number.isFinite(v) || v < 0 || v > maxAbs) return null;
  return v;
}
function calcGrasa(muestra: number | null, ini: number | null, fin: number | null): number | null {
  if (muestra == null || ini == null || fin == null || muestra <= 0) return null;
  const g = ((fin - ini) * 100) / muestra;
  return Number.isFinite(g) ? sanitizePercent(Math.round(g * 10000) / 10000) : null;
}
function calcCeniza(ini: number | null, fin: number | null): number | null {
  if (ini == null || fin == null) return null;
  const c = (fin - ini) * 100;
  return Number.isFinite(c) ? sanitizePercent(Math.round(c * 10000) / 10000) : null;
}
function fmt(n: number | null | undefined, dec = 2): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toFixed(dec);
}
function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}
function parsePrensa(v: unknown): PrensaN {
  const n = typeof v === "number" ? v : Number(v);
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 1;
}

function normalizeRegistro(raw: unknown): RegistroPrensa | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  return {
    id: str(r.id) || makeId(),
    fechaProd: str(r.fechaProd),
    fechaAnalisis: str(r.fechaAnalisis),
    operario: str(r.operario),
    codigoMuestra: str(r.codigoMuestra),
    bigbag: str(r.bigbag),
    prensa: parsePrensa(r.prensa),
    humedad: nOrNull(r.humedad),
    ph: nOrNull(r.ph),
    grasa: nOrNull(r.grasa),
    pesoMuestra: nOrNull(r.pesoMuestra),
    pesoInicialGrasa: nOrNull(r.pesoInicialGrasa),
    pesoFinalGrasa: nOrNull(r.pesoFinalGrasa),
    ceniza: nOrNull(r.ceniza),
    pesoInicialCeniza: nOrNull(r.pesoInicialCeniza),
    pesoFinalCeniza: nOrNull(r.pesoFinalCeniza),
    presion: nOrNull(r.presion),
    bar: nOrNull(r.bar),
    tiempo: str(r.tiempo),
    origen: str(r.origen),
    analista: str(r.analista),
    liberado: Boolean(r.liberado),
    observaciones: str(r.observaciones),
    createdAt: str(r.createdAt) || new Date().toISOString(),
  };
}

function loadRegistros(): RegistroPrensa[] {
  const data = safeGetJSON<unknown>(STORAGE_KEY, []);
  if (!Array.isArray(data) || data.length === 0) return [];
  const out: RegistroPrensa[] = [];
  for (let i = 0; i < data.length; i++) {
    const n = normalizeRegistro(data[i]);
    if (n) out.push(n);
  }
  return out;
}

function emptyForm() {
  return {
    fechaProd: "",
    fechaAnalisis: "",
    operario: "",
    codigoMuestra: "",
    bigbag: "",
    prensa: 1 as PrensaN,
    humedad: null as number | null,
    ph: null as number | null,
    pesoMuestra: null as number | null,
    pesoInicialGrasa: null as number | null,
    pesoFinalGrasa: null as number | null,
    pesoInicialCeniza: null as number | null,
    pesoFinalCeniza: null as number | null,
    presion: 500 as number | null,
    bar: 100 as number | null,
    tiempo: "20+2",
    origen: "",
    analista: "SOLANGE",
    liberado: true,
    observaciones: "",
  };
}

const inputCls =
  "w-full h-10 px-3 rounded-xl border border-slate-200/90 bg-white text-[13.5px] text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-500/10";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-medium text-slate-600 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

const PrensaRow = memo(function PrensaRow({
  e,
  onToggle,
  onView,
  onDelete,
}: {
  e: RegistroPrensa;
  onToggle: (id: string) => void;
  onView: (e: RegistroPrensa) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-3 p-3.5 bg-white border border-slate-200/80 rounded-xl">
      <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 text-[12px] font-bold">
        P{e.prensa}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-[13.5px] font-semibold text-slate-900 truncate">{e.codigoMuestra || "Sin código"}</p>
          <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">BB {e.bigbag || "—"}</span>
          {e.liberado ? (
            <span className="inline-flex items-center gap-0.5 text-[11px] text-emerald-700 font-medium"><CheckCircle2 size={12} /> Liberado</span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-700 font-medium"><XCircle size={12} /> Pendiente</span>
          )}
        </div>
        <p className="text-[12.5px] text-slate-500 mt-0.5 truncate">
          Prod. {fmtDate(e.fechaProd)} · Anál. {fmtDate(e.fechaAnalisis)}
          {e.humedad != null && ` · H ${fmt(e.humedad)}%`}
          {e.ph != null && ` · pH ${fmt(e.ph)}`}
          {e.grasa != null && ` · G ${fmt(e.grasa)}%`}
          {e.operario ? ` · ${e.operario}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        <button type="button" onClick={() => onToggle(e.id)} className="p-2 rounded-lg text-slate-400 hover:bg-emerald-50 hover:text-emerald-600" title={e.liberado ? "Marcar pendiente" : "Liberar"}>
          {e.liberado ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
        </button>
        <button type="button" onClick={() => onView(e)} className="p-2 rounded-lg text-slate-400 hover:bg-sky-50 hover:text-sky-600" title="Ver"><Eye size={15} /></button>
        <button type="button" onClick={() => onDelete(e.id)} className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500" title="Eliminar"><Trash2 size={15} /></button>
      </div>
    </div>
  );
});

export default function RegistroPrensasPage() {
  const [regs, setRegs] = useState<RegistroPrensa[]>([]);
  const [ready, setReady] = useState(false);
  const [vista, setVista] = useState<Vista>("lista");
  const [selected, setSelected] = useState<RegistroPrensa | null>(null);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [filtroPrensa, setFiltroPrensa] = useState<PrensaN | "">("");
  const [filtroLib, setFiltroLib] = useState<"all" | "si" | "no">("all");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showMore, setShowMore] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const id = requestAnimationFrame(() => {
      setTimeout(() => {
        if (cancelled) return;
        setRegs(loadRegistros());
        setReady(true);
      }, 0);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setQ(qInput), 120);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [qInput]);

  useEffect(() => {
    setShowMore(false);
  }, [q, filtroPrensa, filtroLib]);

  const hasData = regs.length > 0;

  const filtered = useMemo(() => {
    if (!hasData) return regs;
    let list = regs;
    if (filtroPrensa) list = list.filter((e) => e.prensa === filtroPrensa);
    if (filtroLib === "si") list = list.filter((e) => e.liberado);
    else if (filtroLib === "no") list = list.filter((e) => !e.liberado);
    if (q) {
      const s = q.toLowerCase();
      list = list.filter(
        (e) =>
          safeLower(e.codigoMuestra).includes(s) ||
          safeLower(e.bigbag).includes(s) ||
          safeLower(e.operario).includes(s) ||
          safeLower(e.origen).includes(s) ||
          safeLower(e.analista).includes(s)
      );
    }
    return list;
  }, [regs, filtroPrensa, filtroLib, q, hasData]);

  const sorted = useMemo(() => {
    if (filtered.length <= 1) return filtered;
    return [...filtered].sort((a, b) => {
      const d = b.fechaProd.localeCompare(a.fechaProd);
      if (d !== 0) return d;
      const bb = b.bigbag.localeCompare(a.bigbag);
      if (bb !== 0) return bb;
      return a.prensa - b.prensa;
    });
  }, [filtered]);

  const visible = useMemo(
    () => (showMore || sorted.length <= 60 ? sorted : sorted.slice(0, 60)),
    [sorted, showMore]
  );

  const stats = useMemo(() => {
    const total = regs.length;
    if (total === 0) {
      return {
        total: 0,
        liberados: 0,
        pendientes: 0,
        avgHumedad: null as number | null,
        avgGrasa: null as number | null,
        byPrensa: {
          1: { n: 0, avgG: null as number | null, minG: null as number | null, maxG: null as number | null },
          2: { n: 0, avgG: null as number | null, minG: null as number | null, maxG: null as number | null },
          3: { n: 0, avgG: null as number | null, minG: null as number | null, maxG: null as number | null },
        },
      };
    }
    let liberados = 0;
    let sumH = 0, nH = 0, sumG = 0, nG = 0;
    const by: Record<PrensaN, { n: number; sumG: number; nG: number; minG: number | null; maxG: number | null }> = {
      1: { n: 0, sumG: 0, nG: 0, minG: null, maxG: null },
      2: { n: 0, sumG: 0, nG: 0, minG: null, maxG: null },
      3: { n: 0, sumG: 0, nG: 0, minG: null, maxG: null },
    };
    for (const e of regs) {
      if (e.liberado) liberados++;
      if (e.humedad != null) { sumH += e.humedad; nH++; }
      if (e.grasa != null) { sumG += e.grasa; nG++; }
      const bp = by[e.prensa];
      bp.n++;
      if (e.grasa != null) {
        bp.sumG += e.grasa;
        bp.nG++;
        bp.minG = bp.minG == null ? e.grasa : Math.min(bp.minG, e.grasa);
        bp.maxG = bp.maxG == null ? e.grasa : Math.max(bp.maxG, e.grasa);
      }
    }
    const mapP = (p: PrensaN) => ({
      n: by[p].n,
      avgG: by[p].nG ? by[p].sumG / by[p].nG : null,
      minG: by[p].minG,
      maxG: by[p].maxG,
    });
    return {
      total,
      liberados,
      pendientes: total - liberados,
      avgHumedad: nH ? sumH / nH : null,
      avgGrasa: nG ? sumG / nG : null,
      byPrensa: { 1: mapP(1), 2: mapP(2), 3: mapP(3) },
    };
  }, [regs]);

  const setF = useCallback(<K extends keyof ReturnType<typeof emptyForm>>(key: K, value: ReturnType<typeof emptyForm>[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const grasaCalc = useMemo(
    () => calcGrasa(form.pesoMuestra, form.pesoInicialGrasa, form.pesoFinalGrasa),
    [form.pesoMuestra, form.pesoInicialGrasa, form.pesoFinalGrasa]
  );
  const cenizaCalc = useMemo(
    () => calcCeniza(form.pesoInicialCeniza, form.pesoFinalCeniza),
    [form.pesoInicialCeniza, form.pesoFinalCeniza]
  );

  const resetForm = useCallback(() => {
    setForm(emptyForm());
    setSaveError("");
  }, []);

  const goNuevo = useCallback(() => {
    resetForm();
    setVista("nuevo");
  }, [resetForm]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!form.fechaProd || !form.fechaAnalisis || !form.codigoMuestra.trim()) {
      setSaveError("Completa fecha de producción, fecha de análisis y código de muestra.");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const nuevo: RegistroPrensa = {
        id: makeId(),
        fechaProd: form.fechaProd,
        fechaAnalisis: form.fechaAnalisis,
        operario: form.operario.trim().slice(0, 40),
        codigoMuestra: form.codigoMuestra.trim().slice(0, 40),
        bigbag: form.bigbag.trim().slice(0, 24),
        prensa: form.prensa,
        humedad: sanitizePercent(form.humedad, 100),
        ph: form.ph != null && form.ph >= 0 && form.ph <= 14 ? form.ph : null,
        grasa: grasaCalc,
        pesoMuestra: form.pesoMuestra,
        pesoInicialGrasa: form.pesoInicialGrasa,
        pesoFinalGrasa: form.pesoFinalGrasa,
        ceniza: cenizaCalc,
        pesoInicialCeniza: form.pesoInicialCeniza,
        pesoFinalCeniza: form.pesoFinalCeniza,
        presion: form.presion,
        bar: form.bar,
        tiempo: form.tiempo.trim().slice(0, 20),
        origen: form.origen.trim().slice(0, 120),
        analista: form.analista.trim().slice(0, 80) || "—",
        liberado: form.liberado,
        observaciones: form.observaciones.trim().slice(0, 2000),
        createdAt: new Date().toISOString(),
      };
      const next = [nuevo, ...regs];
      const res = safeSetJSON(STORAGE_KEY, next);
      if (!res.ok) {
        setSaveError(res.error || "No se pudo guardar");
        return;
      }
      setRegs(next);
      resetForm();
      setVista("lista");
    } catch {
      setSaveError("Error inesperado al guardar. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  const toggleLiberado = useCallback((id: string) => {
    setRegs((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, liberado: !e.liberado } : e));
      const res = safeSetJSON(STORAGE_KEY, next);
      if (!res.ok) {
        alert(res.error || "No se pudo actualizar");
        return prev;
      }
      // Solo actualizar selected si el guardado tuvo éxito (evita desincronización UI/storage)
      setSelected((sel) => (sel && sel.id === id ? { ...sel, liberado: !sel.liberado } : sel));
      return next;
    });
  }, []);

  const handleDelete = useCallback((id: string) => {
    if (!confirm("¿Eliminar este registro de prensa?")) return;
    setRegs((prev) => {
      const next = prev.filter((e) => e.id !== id);
      const res = safeSetJSON(STORAGE_KEY, next);
      if (!res.ok) {
        alert(res.error || "No se pudo eliminar");
        return prev;
      }
      // Solo limpiar selected si el guardado tuvo éxito
      setSelected((sel) => {
        if (sel && sel.id === id) {
          setVista("lista");
          return null;
        }
        return sel;
      });
      return next;
    });
  }, []);

  const onView = useCallback((e: RegistroPrensa) => {
    setSelected(e);
    setVista("ver");
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header className="sticky top-0 z-10 flex items-center gap-2.5 px-4 py-2.5 border-b" style={{ background: "var(--md-surface-container-low)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
        <Link href="/dashboard" className="p-2 rounded-full hover:bg-[var(--md-surface-container)] shrink-0" aria-label="Volver"><ArrowLeft size={18} /></Link>
        <Gauge size={18} className="text-sky-600 shrink-0" />
        <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>Registro de Prensas</h1>
        <span className="hidden sm:inline text-[11px] px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-medium shrink-0">Torta Disco</span>
        {vista === "lista" && (
          <button type="button" onClick={goNuevo} className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-[13px] font-medium shrink-0">
            <Plus size={15} /><span className="sm:inline">Nuevo</span>
          </button>
        )}
      </header>

      <main className="max-w-5xl mx-auto px-4 py-5">
        {vista === "lista" && (
          <>
            {hasData && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                  <Kpi label="Total registros" value={stats.total} />
                  <Kpi label="Liberados" value={stats.liberados} accent="emerald" />
                  <Kpi label="Prom. humedad" value={stats.avgHumedad != null ? `${stats.avgHumedad.toFixed(2)}%` : "—"} />
                  <Kpi label="Prom. % grasa" value={stats.avgGrasa != null ? `${stats.avgGrasa.toFixed(2)}%` : "—"} />
                </div>
                <div className="mb-5 p-4 rounded-2xl border border-slate-200/80 bg-white">
                  <div className="flex items-center gap-2 mb-3">
                    <Disc3 size={16} className="text-sky-600" />
                    <p className="text-[13px] font-semibold text-slate-800">Control % grasa por prensa</p>
                    <span className="text-[11px] text-slate-400 ml-auto">Fluctuación</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {PRENSAS.map((p) => {
                      const s = stats.byPrensa[p];
                      return (
                        <div key={p} className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                          <p className="text-[12px] font-semibold text-sky-800 mb-2">Prensa {p}</p>
                          <div className="grid grid-cols-2 gap-y-1.5 text-[12.5px]">
                            <span className="text-slate-500">Registros</span>
                            <span className="font-medium text-slate-800 text-right">{s.n}</span>
                            <span className="text-slate-500">Prom. grasa</span>
                            <span className="font-medium text-slate-800 text-right">{s.avgG != null ? `${s.avgG.toFixed(2)}%` : "—"}</span>
                            <span className="text-slate-500">Mín / Máx</span>
                            <span className="font-medium text-slate-800 text-right">{s.minG != null && s.maxG != null ? `${s.minG.toFixed(2)} / ${s.maxG.toFixed(2)}` : "—"}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {hasData && (
              <div className="flex flex-col sm:flex-row gap-2 mb-4">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Código, BigBag, operario, origen…" className={`${inputCls} pl-9`} autoComplete="off" />
                </div>
                <select value={filtroPrensa} onChange={(e) => setFiltroPrensa(e.target.value ? (Number(e.target.value) as PrensaN) : "")} className={`${inputCls} sm:w-36`}>
                  <option value="">Todas prensas</option>
                  <option value="1">Prensa 1</option>
                  <option value="2">Prensa 2</option>
                  <option value="3">Prensa 3</option>
                </select>
                <select value={filtroLib} onChange={(e) => setFiltroLib(e.target.value as "all" | "si" | "no")} className={`${inputCls} sm:w-36`}>
                  <option value="all">Todos</option>
                  <option value="si">Liberados</option>
                  <option value="no">Pendientes</option>
                </select>
              </div>
            )}

            {!ready ? (
              <div className="py-20 text-center text-[13px] text-slate-400">Cargando…</div>
            ) : sorted.length === 0 ? (
              <div className="flex flex-col items-center py-14 px-4">
                <div className="w-14 h-14 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mb-4"><Gauge size={26} /></div>
                <p className="text-[15px] font-medium text-slate-800 mb-1">Sin registros de prensa</p>
                <p className="text-[13px] text-slate-500 mb-6 text-center max-w-sm">Torta Disco: humedad, pH, grasa y ceniza por BigBag y prensa (1, 2 o 3). Cálculo de % automático.</p>
                <button type="button" onClick={goNuevo} className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-[14px] font-medium"><Plus size={16} /> Nuevo registro</button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {visible.map((e) => (
                    <PrensaRow key={e.id} e={e} onToggle={toggleLiberado} onView={onView} onDelete={handleDelete} />
                  ))}
                </div>
                {sorted.length > 60 && !showMore && (
                  <button type="button" onClick={() => setShowMore(true)} className="mt-3 w-full py-2.5 text-[13px] font-medium text-sky-600 hover:bg-sky-50 rounded-xl">Mostrar todos ({sorted.length})</button>
                )}
                <p className="mt-3 text-[12px] text-slate-400 text-center">
                  {sorted.length} registro{sorted.length !== 1 ? "s" : ""}{filtered.length !== regs.length ? ` · filtrados de ${regs.length}` : ""}
                </p>
              </>
            )}
          </>
        )}

        {vista === "nuevo" && (
          <form onSubmit={handleSave} className="max-w-3xl">
            <button type="button" onClick={() => setVista("lista")} className="inline-flex items-center gap-2 text-[13.5px] text-slate-500 hover:text-slate-800 mb-4"><ArrowLeft size={15} /> Volver</button>
            <h2 className="text-[19px] font-semibold text-slate-800 mb-0.5">Nuevo registro</h2>
            <p className="text-[13px] text-slate-500 mb-5">Torta Disco Prensa · ensayo por máquina</p>
            {saveError && <p className="mb-4 text-[13px] text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{saveError}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
              <Field label="Fecha de producción *"><input required type="date" value={form.fechaProd} onChange={(e) => setF("fechaProd", e.target.value)} className={inputCls} /></Field>
              <Field label="Fecha de análisis *"><input required type="date" value={form.fechaAnalisis} onChange={(e) => setF("fechaAnalisis", e.target.value)} className={inputCls} /></Field>
              <Field label="Código de muestra *"><input required value={form.codigoMuestra} onChange={(e) => setF("codigoMuestra", e.target.value)} placeholder="32.4.15" className={inputCls} autoComplete="off" /></Field>
              <Field label="BigBag"><input value={form.bigbag} onChange={(e) => setF("bigbag", e.target.value)} placeholder="2284" className={inputCls} autoComplete="off" /></Field>
              <Field label="Prensa *">
                <select required value={form.prensa} onChange={(e) => setF("prensa", Number(e.target.value) as PrensaN)} className={inputCls}>
                  <option value={1}>Prensa 1</option><option value={2}>Prensa 2</option><option value={3}>Prensa 3</option>
                </select>
              </Field>
              <Field label="Operario"><input value={form.operario} onChange={(e) => setF("operario", e.target.value)} placeholder="JIMY, LOPEZ…" className={inputCls} /></Field>
              <Field label="Origen del grano"><input value={form.origen} onChange={(e) => setF("origen", e.target.value)} placeholder="TOCACHE/MOYOBAMBA" className={inputCls} /></Field>
              <Field label="Analista"><input value={form.analista} onChange={(e) => setF("analista", e.target.value)} placeholder="SOLANGE" className={inputCls} /></Field>
            </div>

            <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2.5">Parámetros</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <Field label="% Humedad"><input type="number" step="0.01" value={form.humedad ?? ""} onChange={(e) => setF("humedad", num(e.target.value))} className={inputCls} /></Field>
              <Field label="pH"><input type="number" step="0.01" min={0} max={14} value={form.ph ?? ""} onChange={(e) => setF("ph", num(e.target.value))} className={inputCls} /></Field>
              <Field label="Presión"><input type="number" value={form.presion ?? ""} onChange={(e) => setF("presion", num(e.target.value))} className={inputCls} /></Field>
              <Field label="Bar"><input type="number" value={form.bar ?? ""} onChange={(e) => setF("bar", num(e.target.value))} className={inputCls} /></Field>
              <Field label="Tiempo">
                <input list="tiempos-prensa" value={form.tiempo} onChange={(e) => setF("tiempo", e.target.value)} placeholder="20+2" className={inputCls} />
                <datalist id="tiempos-prensa">{TIEMPOS_COMUNES.map((t) => <option key={t} value={t} />)}</datalist>
              </Field>
            </div>

            <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2.5">% Grasa (automático)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-2">
              <Field label="Peso muestra"><input type="number" step="0.001" value={form.pesoMuestra ?? ""} onChange={(e) => setF("pesoMuestra", num(e.target.value))} className={inputCls} /></Field>
              <Field label="Peso inicial"><input type="number" step="0.001" value={form.pesoInicialGrasa ?? ""} onChange={(e) => setF("pesoInicialGrasa", num(e.target.value))} className={inputCls} /></Field>
              <Field label="Peso final"><input type="number" step="0.001" value={form.pesoFinalGrasa ?? ""} onChange={(e) => setF("pesoFinalGrasa", num(e.target.value))} className={inputCls} /></Field>
              <Field label="% Grasa"><div className={`${inputCls} flex items-center bg-sky-50 text-sky-800 font-semibold border-sky-200`}>{grasaCalc != null ? fmt(grasaCalc, 4) : "—"}</div></Field>
            </div>

            <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2.5 mt-4">% Ceniza (automático)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
              <Field label="Peso inicial"><input type="number" step="0.001" value={form.pesoInicialCeniza ?? ""} onChange={(e) => setF("pesoInicialCeniza", num(e.target.value))} className={inputCls} /></Field>
              <Field label="Peso final"><input type="number" step="0.001" value={form.pesoFinalCeniza ?? ""} onChange={(e) => setF("pesoFinalCeniza", num(e.target.value))} className={inputCls} /></Field>
              <Field label="% Ceniza"><div className={`${inputCls} flex items-center bg-sky-50 text-sky-800 font-semibold border-sky-200`}>{cenizaCalc != null ? fmt(cenizaCalc, 4) : "—"}</div></Field>
            </div>

            <Field label="Observaciones"><textarea value={form.observaciones} onChange={(e) => setF("observaciones", e.target.value)} rows={2} className={`${inputCls} h-auto py-2 resize-none`} /></Field>

            <label className="inline-flex items-center gap-2 text-[13.5px] text-slate-700 cursor-pointer select-none mt-4 mb-5">
              <input type="checkbox" checked={form.liberado} onChange={(e) => setF("liberado", e.target.checked)} className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500" />
              Marcar como liberado
            </label>

            <div className="flex gap-2.5">
              <button type="button" onClick={() => setVista("lista")} className="h-11 px-5 rounded-xl border border-slate-200 text-[14px] font-medium text-slate-600 hover:bg-slate-50">Cancelar</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[14px] font-medium disabled:opacity-60">
                <Save size={15} />{saving ? "Guardando…" : "Guardar registro"}
              </button>
            </div>
          </form>
        )}

        {vista === "ver" && selected && (
          <div className="max-w-3xl">
            <button type="button" onClick={() => { setSelected(null); setVista("lista"); }} className="inline-flex items-center gap-2 text-[13.5px] text-slate-500 hover:text-slate-800 mb-4"><ArrowLeft size={15} /> Volver</button>
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <h2 className="text-[19px] font-semibold text-slate-800">{selected.codigoMuestra || "Sin código"}</h2>
                <p className="text-[13px] text-slate-500 mt-0.5">Prensa {selected.prensa} · BigBag {selected.bigbag || "—"} · {fmtDate(selected.fechaAnalisis)}</p>
              </div>
              <button type="button" onClick={() => toggleLiberado(selected.id)} className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[12.5px] font-medium shrink-0 ${selected.liberado ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-700 border border-amber-200"}`}>
                {selected.liberado ? <><CheckCircle2 size={14} /> Liberado</> : <><XCircle size={14} /> Pendiente</>}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-5">
              <Detail label="Fecha producción" value={fmtDate(selected.fechaProd)} />
              <Detail label="Fecha análisis" value={fmtDate(selected.fechaAnalisis)} />
              <Detail label="Operario" value={selected.operario || "—"} />
              <Detail label="Analista" value={selected.analista || "—"} />
              <Detail label="Origen" value={selected.origen || "—"} />
              <Detail label="Tiempo" value={selected.tiempo || "—"} />
              <Detail label="% Humedad" value={fmt(selected.humedad)} />
              <Detail label="pH" value={fmt(selected.ph)} />
              <Detail label="% Grasa" value={fmt(selected.grasa, 4)} />
              <Detail label="% Ceniza" value={fmt(selected.ceniza, 4)} />
              <Detail label="Presión" value={selected.presion != null ? String(selected.presion) : "—"} />
              <Detail label="Bar" value={selected.bar != null ? String(selected.bar) : "—"} />
            </div>
            {(selected.pesoMuestra != null || selected.pesoInicialCeniza != null) && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5 text-[13px] text-slate-600 space-y-1">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Pesos de laboratorio</p>
                {selected.pesoMuestra != null && <p>Grasa · muestra {fmt(selected.pesoMuestra, 3)} · ini {fmt(selected.pesoInicialGrasa, 3)} · fin {fmt(selected.pesoFinalGrasa, 3)}</p>}
                {selected.pesoInicialCeniza != null && <p>Ceniza · ini {fmt(selected.pesoInicialCeniza, 3)} · fin {fmt(selected.pesoFinalCeniza, 3)}</p>}
              </div>
            )}
            {selected.observaciones ? (
              <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">Observaciones</p>
                <p className="text-[13.5px] text-slate-700 whitespace-pre-wrap">{selected.observaciones}</p>
              </div>
            ) : null}
            <button type="button" onClick={() => handleDelete(selected.id)} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-red-200 text-red-600 text-[13.5px] font-medium hover:bg-red-50"><Trash2 size={14} /> Eliminar</button>
          </div>
        )}
      </main>
    </div>
  );
}

function Kpi({ label, value, accent }: { label: string; value: number | string; accent?: "emerald" | "amber" }) {
  const color = accent === "emerald" ? "text-emerald-700" : accent === "amber" ? "text-amber-700" : "text-slate-900";
  return (
    <div className="p-3.5 rounded-2xl border bg-white border-slate-200/80">
      <p className={`text-[20px] font-semibold leading-none ${color}`}>{typeof value === "number" ? value.toLocaleString() : value}</p>
      <p className="text-[11.5px] text-slate-500 mt-1.5">{label}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl border border-slate-200/80 bg-white">
      <p className="text-[11px] text-slate-400 mb-0.5">{label}</p>
      <p className="text-[13.5px] font-medium text-slate-800">{value}</p>
    </div>
  );
}
