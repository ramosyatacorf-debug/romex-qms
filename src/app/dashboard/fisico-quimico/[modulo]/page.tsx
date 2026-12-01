"use client";

import { useCallback, useEffect, useMemo, useRef, useState, memo } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { useParams, notFound } from "next/navigation";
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
import { getFqModule, type FqModuleDef } from "@/lib/fq-modules";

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

function str(v: unknown): string {
  return typeof v === "string" ? v : v == null ? "" : String(v);
}
function safeLower(v: unknown): string {
  return str(v).toLowerCase();
}
function makeId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch { /* ignore */ }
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
  "w-full h-10 px-3 rounded-xl border border-slate-200/90 bg-white text-[13.5px] text-slate-800 placeholder:text-slate-400 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/10";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-medium text-slate-600 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

const Row = memo(function Row({
  e,
  mod,
  onToggle,
  onView,
  onDelete,
}: {
  e: Ensayo;
  mod: FqModuleDef;
  onToggle: (id: string) => void;
  onView: (e: Ensayo) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-3 p-3.5 bg-white border border-slate-200/80 rounded-xl">
      <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
        <FlaskConical size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-[13.5px] font-semibold text-slate-900 truncate">{e.lote || e.codigoTanque || "Sin lote"}</p>
          {mod.fields.liberado &&
            (e.liberado ? (
              <span className="inline-flex items-center gap-0.5 text-[11px] text-emerald-700 font-medium">
                <CheckCircle2 size={12} /> Liberado
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-700 font-medium">
                <XCircle size={12} /> Pendiente
              </span>
            ))}
        </div>
        <p className="text-[12.5px] text-slate-500 mt-0.5 truncate">
          {fmtDate(e.fechaProduccion)}
          {e.turno ? ` · T${e.turno}` : ""} · Anál. {fmtDate(e.fechaAnalisis)}
          {e.humedad != null && ` · H ${fmt(e.humedad)}%`}
          {e.ph != null && ` · pH ${fmt(e.ph)}`}
          {e.grasa != null && ` · G ${fmt(e.grasa)}%`}
          {e.analista ? ` · ${e.analista}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        {mod.fields.liberado && (
          <button type="button" onClick={() => onToggle(e.id)} className="p-2 rounded-lg text-slate-400 hover:bg-emerald-50 hover:text-emerald-600" title={e.liberado ? "Pendiente" : "Liberar"}>
            {e.liberado ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
          </button>
        )}
        <button type="button" onClick={() => onView(e)} className="p-2 rounded-lg text-slate-400 hover:bg-violet-50 hover:text-violet-600" title="Ver">
          <Eye size={15} />
        </button>
        <button type="button" onClick={() => onDelete(e.id)} className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500" title="Eliminar">
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
});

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
  const [showMore, setShowMore] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const storageKey = mod?.storageKey ?? "";
  const fields = mod?.fields;

  useEffect(() => {
    if (!storageKey) return;
    let cancelled = false;
    const id = requestAnimationFrame(() => {
      setTimeout(() => {
        if (cancelled) return;
        setList(loadList(storageKey));
        setReady(true);
      }, 0);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [storageKey]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setQ(qInput), 120);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [qInput]);

  useEffect(() => setShowMore(false), [q]);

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
    if (filtered.length <= 1) return filtered;
    return [...filtered].sort((a, b) => {
      const d = b.fechaAnalisis.localeCompare(a.fechaAnalisis);
      return d !== 0 ? d : b.createdAt.localeCompare(a.createdAt);
    });
  }, [filtered]);

  const visible = useMemo(
    () => (showMore || sorted.length <= 60 ? sorted : sorted.slice(0, 60)),
    [sorted, showMore]
  );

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

  const resetForm = useCallback(() => {
    setForm(emptyForm());
    setSaveError("");
  }, []);

  const goNuevo = useCallback(() => {
    resetForm();
    setVista("nuevo");
  }, [resetForm]);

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
        analista: form.analista.trim().slice(0, 80) || "—",
        liberado: form.liberado,
        observaciones: form.observaciones.trim().slice(0, 2000),
        createdAt: new Date().toISOString(),
      };
      const next = [nuevo, ...list];
      const res = safeSetJSON(storageKey, next);
      if (!res.ok) {
        setSaveError(res.error || "No se pudo guardar");
        return;
      }
      setList(next);
      resetForm();
      setVista("lista");
    } catch {
      setSaveError("Error inesperado al guardar.");
    } finally {
      setSaving(false);
    }
  };

  const toggleLiberado = useCallback(
    (id: string) => {
      setList((prev) => {
        const next = prev.map((e) => (e.id === id ? { ...e, liberado: !e.liberado } : e));
        const res = safeSetJSON(storageKey, next);
        if (!res.ok) {
          alert(res.error || "No se pudo actualizar");
          return prev;
        }
        return next;
      });
      setSelected((prev) => (prev && prev.id === id ? { ...prev, liberado: !prev.liberado } : prev));
    },
    [storageKey]
  );

  const handleDelete = useCallback(
    (id: string) => {
      if (!confirm("¿Eliminar este registro?")) return;
      setList((prev) => {
        const next = prev.filter((e) => e.id !== id);
        const res = safeSetJSON(storageKey, next);
        if (!res.ok) {
          alert(res.error || "No se pudo eliminar");
          return prev;
        }
        return next;
      });
      setSelected((prev) => {
        if (prev && prev.id === id) {
          setVista("lista");
          return null;
        }
        return prev;
      });
    },
    [storageKey]
  );

  const onView = useCallback((e: Ensayo) => {
    setSelected(e);
    setVista("ver");
  }, []);

  if (!mod) {
    notFound();
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header
        className="sticky top-0 z-10 flex items-center gap-2.5 px-4 py-2.5 border-b"
        style={{
          background: "var(--md-surface-container-low)",
          borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
        }}
      >
        <Link href="/dashboard/fisico-quimico" className="p-2 rounded-full hover:bg-[var(--md-surface-container)] shrink-0" aria-label="Hub">
          <ArrowLeft size={18} />
        </Link>
        <FlaskConical size={18} className="text-violet-600 shrink-0" />
        <div className="min-w-0">
          <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>
            {mod.title}
          </h1>
        </div>
        <span className="hidden sm:inline text-[11px] px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-medium shrink-0">
          {mod.codigo}
        </span>
        {vista === "lista" && (
          <button type="button" onClick={goNuevo} className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-[13px] font-medium shrink-0">
            <Plus size={15} /> Nuevo
          </button>
        )}
      </header>

      <main className="max-w-5xl mx-auto px-4 py-5">
        {vista === "lista" && (
          <>
            {hasData && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                <Kpi label="Total" value={stats.total} />
                {fields?.liberado && <Kpi label="Liberados" value={stats.liberados} accent="emerald" />}
                {fields?.liberado && <Kpi label="Pendientes" value={stats.pendientes} accent="amber" />}
                {fields?.humedad && <Kpi label="Prom. humedad" value={stats.avgH != null ? `${stats.avgH.toFixed(2)}%` : "—"} />}
              </div>
            )}

            {hasData && (
              <div className="relative mb-4">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Buscar lote, tanque, analista…" className={`${inputCls} pl-9`} autoComplete="off" />
              </div>
            )}

            {!ready ? (
              <div className="py-20 text-center text-[13px] text-slate-400">Cargando…</div>
            ) : sorted.length === 0 ? (
              <div className="flex flex-col items-center py-14 px-4">
                <div className="w-14 h-14 rounded-2xl bg-violet-50 text-violet-500 flex items-center justify-center mb-4">
                  <Beaker size={26} />
                </div>
                <p className="text-[15px] font-medium text-slate-800 mb-1">Sin registros en {mod.title}</p>
                <p className="text-[13px] text-slate-500 mb-6 text-center max-w-sm">{mod.description}</p>
                <button type="button" onClick={goNuevo} className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-[14px] font-medium">
                  <Plus size={16} /> Nuevo registro
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {visible.map((e) => (
                    <Row key={e.id} e={e} mod={mod} onToggle={toggleLiberado} onView={onView} onDelete={handleDelete} />
                  ))}
                </div>
                {sorted.length > 60 && !showMore && (
                  <button type="button" onClick={() => setShowMore(true)} className="mt-3 w-full py-2.5 text-[13px] font-medium text-violet-600 hover:bg-violet-50 rounded-xl">
                    Mostrar todos ({sorted.length})
                  </button>
                )}
                <p className="mt-3 text-[12px] text-slate-400 text-center">{sorted.length} registro{sorted.length !== 1 ? "s" : ""}</p>
              </>
            )}
          </>
        )}

        {vista === "nuevo" && (
          <form onSubmit={handleSave} className="max-w-3xl">
            <button type="button" onClick={() => setVista("lista")} className="inline-flex items-center gap-2 text-[13.5px] text-slate-500 hover:text-slate-800 mb-4">
              <ArrowLeft size={15} /> Volver
            </button>
            <h2 className="text-[19px] font-semibold text-slate-800 mb-0.5">Nuevo · {mod.title}</h2>
            <p className="text-[13px] text-slate-500 mb-5">{mod.codigo}</p>
            {saveError && <p className="mb-4 text-[13px] text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{saveError}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
              <Field label="Fecha de producción">
                <input type="date" value={form.fechaProduccion} onChange={(e) => setF("fechaProduccion", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Turno">
                <select value={form.turno} onChange={(e) => setF("turno", e.target.value as "I" | "II" | "")} className={inputCls}>
                  <option value="">—</option>
                  <option value="I">Turno I</option>
                  <option value="II">Turno II</option>
                </select>
              </Field>
              <Field label="Fecha de análisis *">
                <input required type="date" value={form.fechaAnalisis} onChange={(e) => setF("fechaAnalisis", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Lote">
                <input value={form.lote} onChange={(e) => setF("lote", e.target.value)} placeholder="01260102" className={inputCls} autoComplete="off" />
              </Field>
              {fields?.parrilla && (
                <Field label="N° de parrilla">
                  <input type="number" min={1} max={20} value={form.nParrilla ?? ""} onChange={(e) => setF("nParrilla", num(e.target.value))} className={inputCls} />
                </Field>
              )}
              {fields?.tanque && (
                <Field label="Código tanque / muestra">
                  <input value={form.codigoTanque} onChange={(e) => setF("codigoTanque", e.target.value)} className={inputCls} />
                </Field>
              )}
              {fields?.origen && (
                <Field label="Origen del grano">
                  <input value={form.origenGrano} onChange={(e) => setF("origenGrano", e.target.value)} className={inputCls} />
                </Field>
              )}
              {fields?.prensa && (
                <Field label="Prensa (1–3)">
                  <input type="number" min={1} max={3} value={form.prensa ?? ""} onChange={(e) => setF("prensa", num(e.target.value))} className={inputCls} />
                </Field>
              )}
              <Field label="Analista">
                <input value={form.analista} onChange={(e) => setF("analista", e.target.value)} className={inputCls} />
              </Field>
            </div>

            {(fields?.humedad || fields?.ph || fields?.acidez || fields?.fineza) && (
              <>
                <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2.5">Parámetros</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                  {fields?.humedad && (
                    <Field label="% Humedad">
                      <input type="number" step="0.01" value={form.humedad ?? ""} onChange={(e) => setF("humedad", num(e.target.value))} className={inputCls} />
                    </Field>
                  )}
                  {fields?.ph && (
                    <Field label="pH">
                      <input type="number" step="0.01" min={0} max={14} value={form.ph ?? ""} onChange={(e) => setF("ph", num(e.target.value))} className={inputCls} />
                    </Field>
                  )}
                  {fields?.acidez && (
                    <Field label="% Acidez">
                      <input type="number" step="0.01" value={form.acidez ?? ""} onChange={(e) => setF("acidez", num(e.target.value))} className={inputCls} />
                    </Field>
                  )}
                  {fields?.fineza && (
                    <Field label="% Fineza">
                      <input type="number" step="0.01" value={form.fineza ?? ""} onChange={(e) => setF("fineza", num(e.target.value))} className={inputCls} />
                    </Field>
                  )}
                </div>
              </>
            )}

            {fields?.grasa && (
              <>
                <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2.5">% Grasa (automático)</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-2">
                  <Field label="Peso muestra">
                    <input type="number" step="0.001" value={form.pesoMuestraGrasa ?? ""} onChange={(e) => setF("pesoMuestraGrasa", num(e.target.value))} className={inputCls} />
                  </Field>
                  <Field label="Peso inicial">
                    <input type="number" step="0.001" value={form.pesoInicialGrasa ?? ""} onChange={(e) => setF("pesoInicialGrasa", num(e.target.value))} className={inputCls} />
                  </Field>
                  <Field label="Peso final">
                    <input type="number" step="0.001" value={form.pesoFinalGrasa ?? ""} onChange={(e) => setF("pesoFinalGrasa", num(e.target.value))} className={inputCls} />
                  </Field>
                  <Field label="% Grasa">
                    <div className={`${inputCls} flex items-center bg-violet-50 text-violet-800 font-semibold border-violet-200`}>
                      {grasaCalc != null ? fmt(grasaCalc, 4) : "—"}
                    </div>
                  </Field>
                </div>
              </>
            )}

            {fields?.ceniza && (
              <>
                <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2.5 mt-4">% Ceniza (automático)</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                  <Field label="Peso inicial">
                    <input type="number" step="0.001" value={form.pesoInicialCeniza ?? ""} onChange={(e) => setF("pesoInicialCeniza", num(e.target.value))} className={inputCls} />
                  </Field>
                  <Field label="Peso final">
                    <input type="number" step="0.001" value={form.pesoFinalCeniza ?? ""} onChange={(e) => setF("pesoFinalCeniza", num(e.target.value))} className={inputCls} />
                  </Field>
                  <Field label="% Ceniza">
                    <div className={`${inputCls} flex items-center bg-violet-50 text-violet-800 font-semibold border-violet-200`}>
                      {cenizaCalc != null ? fmt(cenizaCalc, 4) : "—"}
                    </div>
                  </Field>
                </div>
              </>
            )}

            <Field label="Observaciones">
              <textarea value={form.observaciones} onChange={(e) => setF("observaciones", e.target.value)} rows={2} className={`${inputCls} h-auto py-2 resize-none`} />
            </Field>

            {fields?.liberado && (
              <label className="inline-flex items-center gap-2 text-[13.5px] text-slate-700 cursor-pointer select-none mt-4 mb-5">
                <input type="checkbox" checked={form.liberado} onChange={(e) => setF("liberado", e.target.checked)} className="w-4 h-4 rounded border-slate-300 text-violet-600" />
                Marcar como liberado
              </label>
            )}

            <div className="flex gap-2.5 mt-4">
              <button type="button" onClick={() => setVista("lista")} className="h-11 px-5 rounded-xl border border-slate-200 text-[14px] font-medium text-slate-600 hover:bg-slate-50">
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[14px] font-medium disabled:opacity-60">
                <Save size={15} />
                {saving ? "Guardando…" : "Guardar"}
              </button>
            </div>
          </form>
        )}

        {vista === "ver" && selected && (
          <div className="max-w-3xl">
            <button type="button" onClick={() => { setSelected(null); setVista("lista"); }} className="inline-flex items-center gap-2 text-[13.5px] text-slate-500 hover:text-slate-800 mb-4">
              <ArrowLeft size={15} /> Volver
            </button>
            <h2 className="text-[19px] font-semibold text-slate-800">{selected.lote || selected.codigoTanque || "Registro"}</h2>
            <p className="text-[13px] text-slate-500 mt-0.5 mb-5">{mod.title} · {fmtDate(selected.fechaAnalisis)}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-5">
              <Detail label="Producción" value={`${fmtDate(selected.fechaProduccion)}${selected.turno ? ` · T${selected.turno}` : ""}`} />
              <Detail label="Análisis" value={fmtDate(selected.fechaAnalisis)} />
              <Detail label="Analista" value={selected.analista || "—"} />
              {selected.humedad != null && <Detail label="% Humedad" value={fmt(selected.humedad)} />}
              {selected.ph != null && <Detail label="pH" value={fmt(selected.ph)} />}
              {selected.grasa != null && <Detail label="% Grasa" value={fmt(selected.grasa, 4)} />}
              {selected.ceniza != null && <Detail label="% Ceniza" value={fmt(selected.ceniza, 4)} />}
              {selected.acidez != null && <Detail label="% Acidez" value={fmt(selected.acidez)} />}
              {selected.fineza != null && <Detail label="% Fineza" value={fmt(selected.fineza)} />}
            </div>
            <button type="button" onClick={() => handleDelete(selected.id)} className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-red-200 text-red-600 text-[13.5px] font-medium hover:bg-red-50">
              <Trash2 size={14} /> Eliminar
            </button>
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
      <p className={`text-[20px] font-semibold leading-none ${color}`}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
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
