"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FlaskConical,
  Plus,
  Search,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Save,
  Beaker,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";

type TipoProducto =
  | "torta_trozada_natural"
  | "torta_trozada_rainforest"
  | "torta_alcalina"
  | "cocoa"
  | "manteca"
  | "licor"
  | "prensa";

interface EnsayoFQ {
  id: string;
  tipoProducto: TipoProducto;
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
  presion: number | null;
  bar: number | null;
  tiempo: string;
  analista: string;
  liberado: boolean;
  observaciones: string;
  createdAt: string;
}

type Vista = "lista" | "nuevo" | "ver";

const STORAGE_KEY = "romex_fisico_quimico";

const TIPOS: { value: TipoProducto; label: string }[] = [
  { value: "torta_trozada_natural", label: "Torta Trozada Natural" },
  { value: "torta_trozada_rainforest", label: "Torta Trozada Rainforest" },
  { value: "torta_alcalina", label: "Torta Alcalina" },
  { value: "cocoa", label: "Cocoa" },
  { value: "manteca", label: "Manteca de Cacao" },
  { value: "licor", label: "Licor" },
  { value: "prensa", label: "Torta Disco (Prensa)" },
];

const TIPO_LABEL: Record<TipoProducto, string> = Object.fromEntries(
  TIPOS.map((t) => [t.value, t.label])
) as Record<TipoProducto, string>;

function num(v: string): number | null {
  if (v === "" || v == null) return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function calcGrasa(muestra: number | null, ini: number | null, fin: number | null): number | null {
  if (muestra == null || ini == null || fin == null || muestra === 0) return null;
  const g = ((fin - ini) * 100) / muestra;
  return Number.isFinite(g) ? Math.round(g * 10000) / 10000 : null;
}

function calcCeniza(ini: number | null, fin: number | null): number | null {
  if (ini == null || fin == null) return null;
  const c = (fin - ini) * 100;
  return Number.isFinite(c) ? Math.round(c * 10000) / 10000 : null;
}

function fmt(n: number | null | undefined, dec = 2): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toFixed(dec);
}

function fmtDate(iso: string): string {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

function emptyForm(): Omit<EnsayoFQ, "id" | "createdAt" | "grasa" | "ceniza"> {
  return {
    tipoProducto: "torta_trozada_natural",
    fechaProduccion: "",
    turno: "I",
    fechaAnalisis: "",
    lote: "",
    nParrilla: null,
    humedad: null,
    ph: null,
    acidez: null,
    fineza: null,
    pesoMuestraGrasa: null,
    pesoInicialGrasa: null,
    pesoFinalGrasa: null,
    pesoInicialCeniza: null,
    pesoFinalCeniza: null,
    codigoTanque: "",
    origenGrano: "",
    presion: null,
    bar: null,
    tiempo: "",
    analista: "SOLANGE",
    liberado: false,
    observaciones: "",
  };
}

const inputCls =
  "w-full h-10 px-3 rounded-xl border border-slate-200/90 bg-white text-[13.5px] text-slate-800 placeholder:text-slate-400 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/10 transition-colors";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-medium text-slate-600 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

export default function FisicoQuimicoPage() {
  const [ensayos, setEnsayos] = useState<EnsayoFQ[]>([]);
  const [vista, setVista] = useState<Vista>("lista");
  const [selected, setSelected] = useState<EnsayoFQ | null>(null);
  const [q, setQ] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<TipoProducto | "">("");
  const [filtroLib, setFiltroLib] = useState<"all" | "si" | "no">("all");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    const data = safeGetJSON<EnsayoFQ[]>(STORAGE_KEY, []);
    setEnsayos(Array.isArray(data) ? data : []);
  }, []);

  const filtered = useMemo(() => {
    let list = ensayos;
    if (filtroTipo) list = list.filter((e) => e.tipoProducto === filtroTipo);
    if (filtroLib === "si") list = list.filter((e) => e.liberado);
    if (filtroLib === "no") list = list.filter((e) => !e.liberado);
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter(
        (e) =>
          e.lote.toLowerCase().includes(s) ||
          e.analista.toLowerCase().includes(s) ||
          e.codigoTanque.toLowerCase().includes(s) ||
          TIPO_LABEL[e.tipoProducto].toLowerCase().includes(s) ||
          e.origenGrano.toLowerCase().includes(s)
      );
    }
    return list;
  }, [ensayos, filtroTipo, filtroLib, q]);

  const sorted = useMemo(
    () =>
      [...filtered].sort((a, b) => {
        const d = b.fechaAnalisis.localeCompare(a.fechaAnalisis);
        return d !== 0 ? d : b.createdAt.localeCompare(a.createdAt);
      }),
    [filtered]
  );

  const visible = useMemo(
    () => (showMore ? sorted : sorted.slice(0, 80)),
    [sorted, showMore]
  );

  const stats = useMemo(() => {
    const total = ensayos.length;
    const liberados = ensayos.reduce((n, e) => n + (e.liberado ? 1 : 0), 0);
    let sumH = 0, nH = 0, sumPh = 0, nPh = 0;
    for (const e of ensayos) {
      if (e.humedad != null) { sumH += e.humedad; nH++; }
      if (e.ph != null) { sumPh += e.ph; nPh++; }
    }
    return {
      total,
      liberados,
      pendientes: total - liberados,
      avgHumedad: nH ? sumH / nH : null,
      avgPh: nPh ? sumPh / nPh : null,
    };
  }, [ensayos]);

  const setF = useCallback(<K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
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

  const needsParilla =
    form.tipoProducto === "torta_trozada_natural" ||
    form.tipoProducto === "torta_trozada_rainforest" ||
    form.tipoProducto === "torta_alcalina" ||
    form.tipoProducto === "cocoa";
  const needsManteca = form.tipoProducto === "manteca";
  const needsPrensa = form.tipoProducto === "prensa";
  const needsFineza = form.tipoProducto === "licor";
  const needsAcidez = form.tipoProducto === "manteca" || form.tipoProducto === "licor";

  const resetForm = () => {
    setForm(emptyForm());
    setSaveError("");
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!form.fechaProduccion || !form.fechaAnalisis || !form.lote.trim()) return;
    setSaving(true);
    setSaveError("");
    try {
      const nuevo: EnsayoFQ = {
        id: crypto.randomUUID(),
        ...form,
        lote: form.lote.trim(),
        analista: form.analista.trim() || "—",
        grasa: grasaCalc,
        ceniza: cenizaCalc,
        createdAt: new Date().toISOString(),
      };
      const next = [nuevo, ...ensayos];
      const res = safeSetJSON(STORAGE_KEY, next);
      if (!res.ok) {
        setSaveError(res.error || "No se pudo guardar");
        return;
      }
      setEnsayos(next);
      resetForm();
      setVista("lista");
    } finally {
      setSaving(false);
    }
  };

  const toggleLiberado = (id: string) => {
    const next = ensayos.map((e) => (e.id === id ? { ...e, liberado: !e.liberado } : e));
    const res = safeSetJSON(STORAGE_KEY, next);
    if (!res.ok) {
      alert(res.error || "No se pudo actualizar");
      return;
    }
    setEnsayos(next);
    if (selected?.id === id) setSelected({ ...selected, liberado: !selected.liberado });
  };

  const handleDelete = (id: string) => {
    if (!confirm("¿Eliminar este ensayo físico-químico?")) return;
    const next = ensayos.filter((e) => e.id !== id);
    const res = safeSetJSON(STORAGE_KEY, next);
    if (!res.ok) {
      alert(res.error || "No se pudo eliminar");
      return;
    }
    setEnsayos(next);
    if (selected?.id === id) {
      setSelected(null);
      setVista("lista");
    }
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header
        className="sticky top-0 z-10 flex items-center gap-3 px-4 py-3 border-b"
        style={{
          background: "var(--md-surface-container-low)",
          borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
        }}
      >
        <Link href="/dashboard" className="p-2 rounded-full hover:bg-[var(--md-surface-container)]">
          <ArrowLeft size={18} />
        </Link>
        <FlaskConical size={20} className="text-[var(--md-primary)]" />
        <h1 className="text-[17px] font-medium" style={{ color: "var(--md-on-surface)" }}>
          Físico Químico
        </h1>
        <span className="text-[12px] px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-medium">
          RRF-01
        </span>
        {vista === "lista" && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setVista("nuevo");
            }}
            className="ml-auto inline-flex items-center gap-2 h-9 px-4 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-[13px] font-medium transition-colors"
          >
            <Plus size={15} /> Nuevo ensayo
          </button>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {vista === "lista" && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <Kpi label="Total ensayos" value={stats.total} />
              <Kpi label="Liberados" value={stats.liberados} accent="emerald" />
              <Kpi label="Pendientes" value={stats.pendientes} accent="amber" />
              <Kpi
                label="Prom. humedad"
                value={stats.avgHumedad != null ? `${stats.avgHumedad.toFixed(2)}%` : "—"}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mb-5">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar lote, analista, tanque, origen…"
                  className={`${inputCls} pl-9`}
                />
              </div>
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value as TipoProducto | "")}
                className={`${inputCls} sm:w-52`}
              >
                <option value="">Todos los productos</option>
                {TIPOS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select
                value={filtroLib}
                onChange={(e) => setFiltroLib(e.target.value as "all" | "si" | "no")}
                className={`${inputCls} sm:w-40`}
              >
                <option value="all">Todos</option>
                <option value="si">Liberados</option>
                <option value="no">Pendientes</option>
              </select>
            </div>

            {sorted.length === 0 ? (
              <div className="flex flex-col items-center py-16 bg-white border border-dashed border-slate-200 rounded-2xl">
                <Beaker size={28} className="text-slate-300 mb-3" />
                <p className="text-[14px] font-medium text-slate-700 mb-1">Sin ensayos aún</p>
                <p className="text-[13px] text-slate-400 mb-5">
                  Registra el primer análisis físico-químico
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setVista("nuevo");
                  }}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-violet-600 text-white text-[13.5px] font-medium"
                >
                  <Plus size={15} /> Nuevo ensayo
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {visible.map((e) => (
                    <div
                      key={e.id}
                      className="flex items-center gap-3 p-3.5 bg-white border border-slate-200/90 rounded-xl hover:border-slate-300 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                        <FlaskConical size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-[13.5px] font-semibold text-slate-900 truncate">
                            {e.lote}
                          </p>
                          <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                            {TIPO_LABEL[e.tipoProducto]}
                          </span>
                          {e.liberado ? (
                            <span className="inline-flex items-center gap-0.5 text-[11px] text-emerald-700 font-medium">
                              <CheckCircle2 size={12} /> Liberado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-700 font-medium">
                              <XCircle size={12} /> Pendiente
                            </span>
                          )}
                        </div>
                        <p className="text-[12.5px] text-slate-500 mt-0.5 truncate">
                          Prod. {fmtDate(e.fechaProduccion)}
                          {e.turno ? ` · T${e.turno}` : ""} · Análisis {fmtDate(e.fechaAnalisis)}
                          {e.humedad != null && ` · H ${fmt(e.humedad)}%`}
                          {e.ph != null && ` · pH ${fmt(e.ph)}`}
                          {e.grasa != null && ` · G ${fmt(e.grasa)}%`}
                          {e.analista && ` · ${e.analista}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleLiberado(e.id)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                          title={e.liberado ? "Marcar pendiente" : "Liberar"}
                        >
                          {e.liberado ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(e);
                            setVista("ver");
                          }}
                          className="p-2 rounded-lg text-slate-400 hover:bg-violet-50 hover:text-violet-600 transition-colors"
                          title="Ver"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(e.id)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {sorted.length > 80 && !showMore && (
                  <button
                    type="button"
                    onClick={() => setShowMore(true)}
                    className="mt-4 w-full py-2.5 text-[13px] font-medium text-violet-600 hover:bg-violet-50 rounded-xl transition-colors"
                  >
                    Mostrar todos ({sorted.length})
                  </button>
                )}
                <p className="mt-3 text-[12px] text-slate-400 text-center">
                  {sorted.length} ensayo{sorted.length !== 1 ? "s" : ""}
                  {filtered.length !== ensayos.length ? ` (filtrados de ${ensayos.length})` : ""}
                </p>
              </>
            )}
          </>
        )}

        {vista === "nuevo" && (
          <form onSubmit={handleSave} className="max-w-3xl">
            <button
              type="button"
              onClick={() => setVista("lista")}
              className="inline-flex items-center gap-2 text-[13.5px] text-slate-500 hover:text-slate-800 mb-5"
            >
              <ArrowLeft size={15} /> Volver al listado
            </button>
            <h2 className="text-[20px] font-semibold text-slate-800 mb-1">Nuevo ensayo</h2>
            <p className="text-[13.5px] text-slate-500 mb-6">
              Registro de resultados físico-químicos · RRF-01
            </p>

            {saveError && (
              <p className="mb-4 text-[13px] text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {saveError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              <Field label="Tipo de producto *">
                <select
                  required
                  value={form.tipoProducto}
                  onChange={(e) => setF("tipoProducto", e.target.value as TipoProducto)}
                  className={inputCls}
                >
                  {TIPOS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Lote *">
                <input
                  required
                  value={form.lote}
                  onChange={(e) => setF("lote", e.target.value)}
                  placeholder="01260102"
                  className={inputCls}
                />
              </Field>
              <Field label="Fecha de producción *">
                <input
                  required
                  type="date"
                  value={form.fechaProduccion}
                  onChange={(e) => setF("fechaProduccion", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Turno">
                <select
                  value={form.turno}
                  onChange={(e) => setF("turno", e.target.value as "I" | "II" | "")}
                  className={inputCls}
                >
                  <option value="">—</option>
                  <option value="I">Turno I</option>
                  <option value="II">Turno II</option>
                </select>
              </Field>
              <Field label="Fecha de análisis *">
                <input
                  required
                  type="date"
                  value={form.fechaAnalisis}
                  onChange={(e) => setF("fechaAnalisis", e.target.value)}
                  className={inputCls}
                />
              </Field>
              {needsParilla && (
                <Field label="N° de parrilla">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.nParrilla ?? ""}
                    onChange={(e) => setF("nParrilla", num(e.target.value))}
                    className={inputCls}
                  />
                </Field>
              )}
              <Field label="Analista">
                <input
                  value={form.analista}
                  onChange={(e) => setF("analista", e.target.value)}
                  placeholder="SOLANGE"
                  className={inputCls}
                />
              </Field>
            </div>

            <h3 className="text-[12px] font-semibold text-slate-500 uppercase tracking-wide mb-3 mt-2">
              Parámetros
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <Field label="% Humedad">
                <input
                  type="number"
                  step="0.01"
                  value={form.humedad ?? ""}
                  onChange={(e) => setF("humedad", num(e.target.value))}
                  className={inputCls}
                />
              </Field>
              <Field label="pH">
                <input
                  type="number"
                  step="0.01"
                  value={form.ph ?? ""}
                  onChange={(e) => setF("ph", num(e.target.value))}
                  className={inputCls}
                />
              </Field>
              {needsAcidez && (
                <Field label="% Acidez">
                  <input
                    type="number"
                    step="0.01"
                    value={form.acidez ?? ""}
                    onChange={(e) => setF("acidez", num(e.target.value))}
                    className={inputCls}
                  />
                </Field>
              )}
              {needsFineza && (
                <Field label="% Fineza">
                  <input
                    type="number"
                    step="0.01"
                    value={form.fineza ?? ""}
                    onChange={(e) => setF("fineza", num(e.target.value))}
                    className={inputCls}
                  />
                </Field>
              )}
            </div>

            <h3 className="text-[12px] font-semibold text-slate-500 uppercase tracking-wide mb-3">
              % Grasa (cálculo automático)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-2">
              <Field label="Peso muestra">
                <input
                  type="number"
                  step="0.001"
                  value={form.pesoMuestraGrasa ?? ""}
                  onChange={(e) => setF("pesoMuestraGrasa", num(e.target.value))}
                  className={inputCls}
                />
              </Field>
              <Field label="Peso inicial">
                <input
                  type="number"
                  step="0.001"
                  value={form.pesoInicialGrasa ?? ""}
                  onChange={(e) => setF("pesoInicialGrasa", num(e.target.value))}
                  className={inputCls}
                />
              </Field>
              <Field label="Peso final">
                <input
                  type="number"
                  step="0.001"
                  value={form.pesoFinalGrasa ?? ""}
                  onChange={(e) => setF("pesoFinalGrasa", num(e.target.value))}
                  className={inputCls}
                />
              </Field>
              <Field label="% Grasa">
                <div className={`${inputCls} flex items-center bg-violet-50 text-violet-800 font-semibold border-violet-200`}>
                  {grasaCalc != null ? fmt(grasaCalc, 4) : "—"}
                </div>
              </Field>
            </div>

            <h3 className="text-[12px] font-semibold text-slate-500 uppercase tracking-wide mb-3 mt-5">
              % Ceniza (cálculo automático)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
              <Field label="Peso inicial">
                <input
                  type="number"
                  step="0.001"
                  value={form.pesoInicialCeniza ?? ""}
                  onChange={(e) => setF("pesoInicialCeniza", num(e.target.value))}
                  className={inputCls}
                />
              </Field>
              <Field label="Peso final">
                <input
                  type="number"
                  step="0.001"
                  value={form.pesoFinalCeniza ?? ""}
                  onChange={(e) => setF("pesoFinalCeniza", num(e.target.value))}
                  className={inputCls}
                />
              </Field>
              <Field label="% Ceniza">
                <div className={`${inputCls} flex items-center bg-violet-50 text-violet-800 font-semibold border-violet-200`}>
                  {cenizaCalc != null ? fmt(cenizaCalc, 4) : "—"}
                </div>
              </Field>
            </div>

            {(needsManteca || needsPrensa || needsFineza) && (
              <>
                <h3 className="text-[12px] font-semibold text-slate-500 uppercase tracking-wide mb-3">
                  Datos adicionales
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                  {(needsManteca || needsPrensa) && (
                    <>
                      <Field label="Código de tanque / muestra">
                        <input
                          value={form.codigoTanque}
                          onChange={(e) => setF("codigoTanque", e.target.value)}
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Origen del grano">
                        <input
                          value={form.origenGrano}
                          onChange={(e) => setF("origenGrano", e.target.value)}
                          placeholder="Tocache, Ayacucho…"
                          className={inputCls}
                        />
                      </Field>
                    </>
                  )}
                  {needsPrensa && (
                    <>
                      <Field label="Presión">
                        <input
                          type="number"
                          value={form.presion ?? ""}
                          onChange={(e) => setF("presion", num(e.target.value))}
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Bar">
                        <input
                          type="number"
                          value={form.bar ?? ""}
                          onChange={(e) => setF("bar", num(e.target.value))}
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Tiempo">
                        <input
                          value={form.tiempo}
                          onChange={(e) => setF("tiempo", e.target.value)}
                          placeholder="20+2"
                          className={inputCls}
                        />
                      </Field>
                    </>
                  )}
                </div>
              </>
            )}

            <Field label="Observaciones">
              <textarea
                value={form.observaciones}
                onChange={(e) => setF("observaciones", e.target.value)}
                rows={2}
                className={`${inputCls} h-auto py-2 resize-none`}
              />
            </Field>

            <div className="flex items-center gap-3 mt-4 mb-6">
              <label className="inline-flex items-center gap-2 text-[13.5px] text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.liberado}
                  onChange={(e) => setF("liberado", e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                />
                Marcar como liberado
              </label>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setVista("lista")}
                className="h-11 px-5 rounded-xl border border-slate-200 text-[14px] font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[14px] font-medium disabled:opacity-60 transition-colors"
              >
                <Save size={15} />
                {saving ? "Guardando…" : "Guardar ensayo"}
              </button>
            </div>
          </form>
        )}

        {vista === "ver" && selected && (
          <div className="max-w-3xl">
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setVista("lista");
              }}
              className="inline-flex items-center gap-2 text-[13.5px] text-slate-500 hover:text-slate-800 mb-5"
            >
              <ArrowLeft size={15} /> Volver al listado
            </button>

            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h2 className="text-[20px] font-semibold text-slate-800">
                  Lote {selected.lote}
                </h2>
                <p className="text-[13.5px] text-slate-500 mt-1">
                  {TIPO_LABEL[selected.tipoProducto]} · Análisis {fmtDate(selected.fechaAnalisis)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleLiberado(selected.id)}
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[12.5px] font-medium transition-colors ${
                  selected.liberado
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-amber-50 text-amber-700 border border-amber-200"
                }`}
              >
                {selected.liberado ? (
                  <>
                    <CheckCircle2 size={14} /> Liberado
                  </>
                ) : (
                  <>
                    <XCircle size={14} /> Pendiente
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
              <Detail label="Fecha producción" value={`${fmtDate(selected.fechaProduccion)}${selected.turno ? ` · T${selected.turno}` : ""}`} />
              <Detail label="Fecha análisis" value={fmtDate(selected.fechaAnalisis)} />
              <Detail label="Analista" value={selected.analista || "—"} />
              {selected.nParrilla != null && <Detail label="N° Parrilla" value={String(selected.nParrilla)} />}
              <Detail label="% Humedad" value={fmt(selected.humedad)} />
              <Detail label="pH" value={fmt(selected.ph)} />
              <Detail label="% Grasa" value={fmt(selected.grasa, 4)} />
              <Detail label="% Ceniza" value={fmt(selected.ceniza, 4)} />
              {selected.acidez != null && <Detail label="% Acidez" value={fmt(selected.acidez)} />}
              {selected.fineza != null && <Detail label="% Fineza" value={fmt(selected.fineza)} />}
              {selected.codigoTanque && <Detail label="Cód. tanque" value={selected.codigoTanque} />}
              {selected.origenGrano && <Detail label="Origen" value={selected.origenGrano} />}
              {selected.presion != null && <Detail label="Presión" value={String(selected.presion)} />}
              {selected.bar != null && <Detail label="Bar" value={String(selected.bar)} />}
              {selected.tiempo && <Detail label="Tiempo" value={selected.tiempo} />}
            </div>

            {(selected.pesoMuestraGrasa != null || selected.pesoInicialCeniza != null) && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 text-[13px] text-slate-600 space-y-1">
                <p className="text-[12px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  Pesos de laboratorio
                </p>
                {selected.pesoMuestraGrasa != null && (
                  <p>
                    Grasa · muestra {fmt(selected.pesoMuestraGrasa, 3)} · ini{" "}
                    {fmt(selected.pesoInicialGrasa, 3)} · fin {fmt(selected.pesoFinalGrasa, 3)}
                  </p>
                )}
                {selected.pesoInicialCeniza != null && (
                  <p>
                    Ceniza · ini {fmt(selected.pesoInicialCeniza, 3)} · fin{" "}
                    {fmt(selected.pesoFinalCeniza, 3)}
                  </p>
                )}
              </div>
            )}

            {selected.observaciones && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6">
                <p className="text-[12px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                  Observaciones
                </p>
                <p className="text-[13.5px] text-slate-700 whitespace-pre-wrap">
                  {selected.observaciones}
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleDelete(selected.id)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-red-200 text-red-600 text-[13.5px] font-medium hover:bg-red-50"
              >
                <Trash2 size={14} /> Eliminar
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Kpi({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: "emerald" | "amber";
}) {
  const color =
    accent === "emerald"
      ? "text-emerald-700"
      : accent === "amber"
        ? "text-amber-700"
        : "text-slate-900";
  return (
    <div className="p-4 rounded-2xl border bg-white border-slate-200/90">
      <p className={`text-[22px] font-semibold leading-none ${color}`}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      <p className="text-[12px] text-slate-500 mt-1.5">{label}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl border border-slate-200/90 bg-white">
      <p className="text-[11px] text-slate-400 mb-0.5">{label}</p>
      <p className="text-[13.5px] font-medium text-slate-800">{value}</p>
    </div>
  );
}
