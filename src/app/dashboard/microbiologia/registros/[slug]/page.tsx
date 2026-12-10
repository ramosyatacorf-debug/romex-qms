"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  CheckCircle2,
  XCircle,
  Save,
  Microscope,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import { getMicroModule, type MicroModuleDef } from "@/lib/micro-modules";
import type { MicroRow, Turno } from "@/lib/micro-types";
import { assayFromInput, assayToDisplay, emptyAssay, makeId, assayToChart } from "@/lib/micro-types";
import MicroLoteChart from "@/components/MicroLoteChart";

type Vista = "lista" | "nuevo";

function loadList(key: string): MicroRow[] {
  const data = safeGetJSON<unknown>(key, []);
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is MicroRow => {
    if (!item || typeof item !== "object") return false;
    const r = item as Record<string, unknown>;
    return typeof r.id === "string" && typeof r.fechaAnalisis === "string";
  });
}

function emptyForm() {
  return {
    fechaAnalisis: "",
    fechaProduccion: "",
    turno: "I" as Turno,
    parrilla: "",
    lote: "",
    rtaw: "",
    mohos: "",
    cTotales: "",
    eColi: "",
    enterobacterias: "",
    levaduras: "",
    sAureus: "",
    analista: "",
    observaciones: "",
    liberado: false,
  };
}

/** Texto de análisis por lote, al estilo del Excel de laboratorio. */
function analisisLote(rows: MicroRow[]): { nivel: "favorable" | "aceptable" | "alerta"; texto: string } {
  const rtaws = rows.map((r) => assayToChart(r.rtaw)).filter((n): n is number => n != null);
  const mohos = rows.map((r) => assayToChart(r.mohos)).filter((n): n is number => n != null);
  const maxR = rtaws.length ? Math.max(...rtaws) : 0;
  const maxM = mohos.length ? Math.max(...mohos) : 0;
  const allPathLow = rows.every((r) => {
    const vals = [r.eColi, r.enterobacterias, r.levaduras, r.sAureus, r.cTotales];
    return vals.every((a) => !a || a.kind === "empty" || a.kind === "lt" || (a.kind === "number" && (a.value ?? 0) < 10));
  });

  if (maxR <= 500 && maxM <= 20 && allPathLow) {
    return {
      nivel: "favorable",
      texto:
        "El lote presenta una condición microbiológica muy favorable, reflejando un adecuado control de las Buenas Prácticas de Manufactura (BPM) y de los procedimientos de limpieza y desinfección. La tendencia observada es estable y uniforme en las muestras, sin evidenciar desviaciones microbiológicas significativas. El lote puede considerarse APROBADO para su uso.",
    };
  }
  if (maxR <= 5000 && maxM <= 50 && allPathLow) {
    return {
      nivel: "aceptable",
      texto:
        "El lote presenta una condición microbiológica aceptable. Los valores de RTAW/Mohos se mantienen dentro de rangos controlados y los indicadores de patógenos no muestran desviaciones. Se recomienda mantener el seguimiento de las próximas parrillas.",
    };
  }
  return {
    nivel: "alerta",
    texto:
      "Se observan valores elevados de carga microbiana (RTAW y/o Mohos) en una o más parrillas. Revisar condiciones de proceso, higiene y almacenamiento antes de liberar el lote.",
  };
}

const inputCls =
  "w-full h-10 px-3 rounded-xl border text-[13.5px] outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--md-primary)_25%,transparent)]";

export default function MicroRegistroSlugPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const mod: MicroModuleDef | undefined = getMicroModule(slug);

  const [list, setList] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [vista, setVista] = useState<Vista>("lista");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const storageKey = mod?.storageKey ?? "";

  useEffect(() => {
    if (!storageKey) return;
    setList(loadList(storageKey));
    setReady(true);
  }, [storageKey]);

  const filtered = useMemo(() => {
    if (!q.trim()) return list;
    const s = q.toLowerCase();
    return list.filter(
      (r) =>
        r.lote.toLowerCase().includes(s) ||
        r.parrilla.toLowerCase().includes(s) ||
        r.analista.toLowerCase().includes(s)
    );
  }, [list, q]);

  /** Grupos por lote (como bloques del Excel). */
  const gruposLote = useMemo(() => {
    const map = new Map<string, MicroRow[]>();
    for (const r of filtered) {
      const key = r.lote?.trim() || "(sin lote)";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(r);
    }
    const entries = [...map.entries()].map(([lote, rows]) => {
      const ordered = [...rows].sort((a, b) =>
        a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true })
      );
      const fechaMax = ordered.map((r) => r.fechaAnalisis).sort().at(-1) || "";
      return { lote, rows: ordered, fechaMax };
    });
    entries.sort((a, b) => b.fechaMax.localeCompare(a.fechaMax) || b.lote.localeCompare(a.lote));
    return entries;
  }, [filtered]);

  const setF = useCallback(<K extends keyof ReturnType<typeof emptyForm>>(key: K, value: ReturnType<typeof emptyForm>[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleSave = (ev: FormEvent) => {
    ev.preventDefault();
    if (!form.fechaAnalisis || !form.lote.trim()) {
      setSaveError("Fecha de análisis y lote son obligatorios.");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const nuevo: MicroRow = {
        id: makeId(),
        fechaAnalisis: form.fechaAnalisis,
        fechaProduccion: form.fechaProduccion,
        turno: form.turno,
        parrilla: form.parrilla.trim().slice(0, 32),
        lote: form.lote.trim().slice(0, 64),
        rtaw: assayFromInput(form.rtaw),
        mohos: assayFromInput(form.mohos),
        cTotales: assayFromInput(form.cTotales),
        eColi: assayFromInput(form.eColi),
        enterobacterias: assayFromInput(form.enterobacterias),
        levaduras: assayFromInput(form.levaduras),
        sAureus: assayFromInput(form.sAureus),
        analista: form.analista.trim().slice(0, 80),
        liberado: form.liberado,
        liberadoPor: form.liberado ? "Sistema" : "",
        fechaLiberacion: form.liberado ? new Date().toISOString().slice(0, 10) : "",
        observaciones: form.observaciones.trim().slice(0, 1000),
        createdAt: new Date().toISOString(),
      };
      const next = [nuevo, ...list];
      const res = safeSetJSON(storageKey, next);
      if (!res.ok) {
        setSaveError(res.error || "No se pudo guardar");
        return;
      }
      setList(next);
      setForm(emptyForm());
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
        const next = prev.map((r) => {
          if (r.id !== id) return r;
          const liberado = !r.liberado;
          return {
            ...r,
            liberado,
            liberadoPor: liberado ? "Sistema" : "",
            fechaLiberacion: liberado ? new Date().toISOString().slice(0, 10) : "",
          };
        });
        const res = safeSetJSON(storageKey, next);
        if (!res.ok) {
          alert(res.error || "No se pudo actualizar");
          return prev;
        }
        return next;
      });
    },
    [storageKey]
  );

  const handleDelete = useCallback(
    (id: string) => {
      if (!confirm("¿Eliminar este registro?")) return;
      setList((prev) => {
        const next = prev.filter((r) => r.id !== id);
        const res = safeSetJSON(storageKey, next);
        if (!res.ok) {
          alert(res.error || "No se pudo eliminar");
          return prev;
        }
        return next;
      });
    },
    [storageKey]
  );

  if (!mod) {
    return (
      <DashboardShell>
        <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--md-surface)" }}>
          <div className="text-center max-w-md px-4">
            <Microscope size={40} className="mx-auto mb-3 text-slate-400" />
            <h1 className="text-lg font-medium mb-2">Módulo no encontrado</h1>
            <Link href="/dashboard/microbiologia/registros" className="text-sm text-blue-600">
              Volver a registros
            </Link>
          </div>
        </div>
      </DashboardShell>
    );
  }

  if (!mod.ready) {
    return (
      <DashboardShell>
        <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--md-surface)" }}>
          <div className="text-center max-w-md px-4">
            <h1 className="text-lg font-medium mb-2">{mod.title}</h1>
            <p className="text-sm mb-4 text-slate-500">Próximamente</p>
            <Link href="/dashboard/microbiologia/registros" className="text-sm text-blue-600">
              Volver
            </Link>
          </div>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
        <header
          className="sticky top-0 z-10 h-[64px] flex items-center gap-2.5 px-4 sm:px-6 border-b"
          style={{
            background: "var(--md-surface-container-low)",
            borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
          }}
        >
          <Link
            href="/dashboard/microbiologia/registros"
            className="p-2 rounded-full hover:bg-[var(--md-surface-container)] shrink-0"
            aria-label="Volver"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>
              {mod.title}
            </h1>
            <p className="text-[11px]" style={{ color: "var(--md-on-surface-variant)" }}>
              {mod.short} · tablas por lote
            </p>
          </div>
          {vista === "lista" && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyForm());
                setVista("nuevo");
              }}
              className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-white text-[13px] font-medium shrink-0"
              style={{ background: "var(--md-primary)" }}
            >
              <Plus size={15} /> Nuevo
            </button>
          )}
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          {vista === "lista" && (
            <>
              <div className="relative mb-5 max-w-md">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: "var(--md-on-surface-variant)" }}
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar lote, parrilla, analista…"
                  className={`${inputCls} pl-9`}
                  style={{
                    background: "var(--md-surface-container-lowest)",
                    borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                    color: "var(--md-on-surface)",
                  }}
                  autoComplete="off"
                />
              </div>

              {!ready ? (
                <div className="py-20 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>
                  Cargando…
                </div>
              ) : gruposLote.length === 0 ? (
                <div className="flex flex-col items-center py-14 px-4">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
                    style={{
                      background: "var(--md-primary-container)",
                      color: "var(--md-on-primary-container)",
                    }}
                  >
                    <Microscope size={26} />
                  </div>
                  <p className="text-[15px] font-medium mb-1" style={{ color: "var(--md-on-surface)" }}>
                    Sin registros en {mod.title}
                  </p>
                  <p className="text-[13px] mb-6 text-center max-w-sm" style={{ color: "var(--md-on-surface-variant)" }}>
                    Cada lote se muestra como tabla (parrillas N-1…N-8) con gráfico RTAW / Mohos y análisis, como en el Excel de laboratorio.
                  </p>
                  <button
                    type="button"
                    onClick={() => setVista("nuevo")}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-white text-[13.5px] font-medium"
                    style={{ background: "var(--md-primary)" }}
                  >
                    <Plus size={16} /> Crear primer registro
                  </button>
                </div>
              ) : (
                <div className="space-y-10">
                  {gruposLote.map(({ lote, rows }) => {
                    const an = analisisLote(rows);
                    const liberados = rows.filter((r) => r.liberado).length;
                    return (
                      <section
                        key={lote}
                        className="rounded-2xl border overflow-hidden"
                        style={{
                          background: "var(--md-surface-container-lowest)",
                          borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                          boxShadow: "var(--md-elevation-1)",
                        }}
                      >
                        <div
                          className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b"
                          style={{
                            borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
                          }}
                        >
                          <div>
                            <p
                              className="text-[11px] font-medium uppercase tracking-[0.08em]"
                              style={{ color: "var(--md-on-surface-variant)" }}
                            >
                              Lote
                            </p>
                            <h2 className="text-[17px] font-medium" style={{ color: "var(--md-on-surface)" }}>
                              {lote}
                            </h2>
                          </div>
                          <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                            {rows.length} parrilla{rows.length === 1 ? "" : "s"} · {liberados} liberada
                            {liberados === 1 ? "" : "s"}
                          </p>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-[12px] min-w-[960px]">
                            <thead>
                              <tr
                                style={{
                                  background: "var(--md-surface-container)",
                                  color: "var(--md-on-surface-variant)",
                                }}
                              >
                                {[
                                  "Fecha análisis",
                                  "Fecha prod.",
                                  "Turno",
                                  "Parrilla",
                                  "RTAW",
                                  "Mohos",
                                  "C. totales",
                                  "E. coli",
                                  "Enterobact.",
                                  "Levaduras",
                                  "S. aureus",
                                  "Analista",
                                  "Estado",
                                  "Liberado por",
                                  "F. liberación",
                                  "",
                                ].map((h) => (
                                  <th key={h} className="px-2.5 py-2 font-medium whitespace-nowrap">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((r) => (
                                <tr
                                  key={r.id}
                                  className="border-t"
                                  style={{
                                    borderColor:
                                      "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)",
                                    color: "var(--md-on-surface)",
                                  }}
                                >
                                  <td className="px-2.5 py-2 whitespace-nowrap">{r.fechaAnalisis || "—"}</td>
                                  <td className="px-2.5 py-2 whitespace-nowrap">{r.fechaProduccion || "—"}</td>
                                  <td className="px-2.5 py-2">{r.turno || "—"}</td>
                                  <td className="px-2.5 py-2 font-medium">{r.parrilla || "—"}</td>
                                  <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.rtaw)}</td>
                                  <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.mohos)}</td>
                                  <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.cTotales)}</td>
                                  <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.eColi)}</td>
                                  <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.enterobacterias)}</td>
                                  <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.levaduras)}</td>
                                  <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.sAureus)}</td>
                                  <td className="px-2.5 py-2">{r.analista || "—"}</td>
                                  <td className="px-2.5 py-2">
                                    {r.liberado ? (
                                      <span className="text-emerald-700 font-medium">Liberado</span>
                                    ) : (
                                      <span className="text-amber-700 font-medium">Pendiente</span>
                                    )}
                                  </td>
                                  <td className="px-2.5 py-2">{r.liberadoPor || "—"}</td>
                                  <td className="px-2.5 py-2 whitespace-nowrap">{r.fechaLiberacion || "—"}</td>
                                  <td className="px-2.5 py-2">
                                    <div className="flex items-center gap-0.5">
                                      <button
                                        type="button"
                                        onClick={() => toggleLiberado(r.id)}
                                        className="p-1.5 rounded-lg hover:bg-[var(--md-surface-container)]"
                                        title={r.liberado ? "Anular liberación" : "Liberar"}
                                      >
                                        {r.liberado ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDelete(r.id)}
                                        className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500"
                                        title="Eliminar"
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4 border-t" style={{
                          borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
                        }}>
                          <MicroLoteChart lote={lote} rows={rows} height={200} />
                          <div
                            className="rounded-2xl border p-4 text-[13px] leading-relaxed"
                            style={{
                              borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                              background:
                                an.nivel === "favorable"
                                  ? "color-mix(in srgb, #2e7d32 8%, var(--md-surface-container-lowest))"
                                  : an.nivel === "aceptable"
                                    ? "color-mix(in srgb, #f9a825 10%, var(--md-surface-container-lowest))"
                                    : "color-mix(in srgb, var(--md-error) 8%, var(--md-surface-container-lowest))",
                              color: "var(--md-on-surface)",
                            }}
                          >
                            <p
                              className="text-[11px] font-medium uppercase tracking-[0.08em] mb-2"
                              style={{ color: "var(--md-on-surface-variant)" }}
                            >
                              Análisis del lote
                            </p>
                            <p>{an.texto}</p>
                          </div>
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {vista === "nuevo" && (
            <form onSubmit={handleSave} className="max-w-2xl space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>
                    Fecha análisis *
                  </label>
                  <input type="date" required value={form.fechaAnalisis} onChange={(e) => setF("fechaAnalisis", e.target.value)} className={inputCls} style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>
                    Fecha producción
                  </label>
                  <input type="date" value={form.fechaProduccion} onChange={(e) => setF("fechaProduccion", e.target.value)} className={inputCls} style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>
                    Lote *
                  </label>
                  <input value={form.lote} onChange={(e) => setF("lote", e.target.value)} className={inputCls} required placeholder="Ej. 2260102" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>
                    Parrilla
                  </label>
                  <input value={form.parrilla} onChange={(e) => setF("parrilla", e.target.value)} className={inputCls} placeholder={mod.parrillasDefault[0] || "N-1"} style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>RTAW</label>
                  <input value={form.rtaw} onChange={(e) => setF("rtaw", e.target.value)} className={inputCls} placeholder="120, <10, NPC" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>Mohos</label>
                  <input value={form.mohos} onChange={(e) => setF("mohos", e.target.value)} className={inputCls} placeholder="10, <10" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>C. totales</label>
                  <input value={form.cTotales} onChange={(e) => setF("cTotales", e.target.value)} className={inputCls} placeholder="<10" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>E. coli</label>
                  <input value={form.eColi} onChange={(e) => setF("eColi", e.target.value)} className={inputCls} placeholder="<10" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>Enterobacterias</label>
                  <input value={form.enterobacterias} onChange={(e) => setF("enterobacterias", e.target.value)} className={inputCls} placeholder="<10" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>Levaduras</label>
                  <input value={form.levaduras} onChange={(e) => setF("levaduras", e.target.value)} className={inputCls} placeholder="<10" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>S. aureus</label>
                  <input value={form.sAureus} onChange={(e) => setF("sAureus", e.target.value)} className={inputCls} placeholder="<10" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>Analista</label>
                  <input value={form.analista} onChange={(e) => setF("analista", e.target.value)} className={inputCls} placeholder="ZORKA" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
                </div>
              </div>
              {saveError && <p className="text-[13px] text-red-600">{saveError}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-white text-[13.5px] font-medium disabled:opacity-60" style={{ background: "var(--md-primary)" }}>
                  <Save size={15} /> {saving ? "Guardando…" : "Guardar"}
                </button>
                <button type="button" onClick={() => setVista("lista")} className="h-10 px-4 rounded-full border text-[13.5px]" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
    </DashboardShell>
  );
}
