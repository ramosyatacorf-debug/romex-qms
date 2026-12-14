"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  Microscope,
  BarChart3,
  Pencil,
  X,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import { getMicroModule } from "@/lib/micro-modules";
import type { MicroRow, AssayValue, Turno } from "@/lib/micro-types";
import {
  assayFromInput,
  assayToDisplay,
  emptyAssay,
  makeId,
} from "@/lib/micro-types";
import MicroLoteChart from "@/components/MicroLoteChart";
import { seedForSlug } from "@/lib/micro-seed";
import PrensaRegistros from "@/components/PrensaRegistros";
import TrozadaLimaRegistros from "@/components/TrozadaLimaRegistros";
import ControlTemperatura from "@/components/ControlTemperatura";
import LicorRegistros from "@/components/LicorRegistros";
import PlaguicidasRegistros from "@/components/PlaguicidasRegistros";
import RecuperacionesRegistros from "@/components/RecuperacionesRegistros";
import MicroChartPanel from "@/components/MicroChartPanel";

type Vista = "lista" | "editar";
type LoteStatus = "Pendiente" | "En proceso" | "Liberado parcial" | "Liberado";

function loadRows(key: string): MicroRow[] {
  const raw = safeGetJSON<unknown>(key, []);
  if (!Array.isArray(raw)) return [];
  const out: MicroRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const av = (v: unknown): AssayValue => {
      if (v && typeof v === "object" && "kind" in (v as object)) return v as AssayValue;
      if (typeof v === "number") return { kind: "number", value: v };
      if (typeof v === "string") return assayFromInput(v);
      return emptyAssay();
    };
    out.push({
      id: String(r.id || makeId()),
      fechaAnalisis: String(r.fechaAnalisis || ""),
      fechaProduccion: String(r.fechaProduccion || ""),
      turno: (r.turno === "I" || r.turno === "II" || r.turno === "I-II" || r.turno === "III" ? r.turno : "") as Turno,
      parrilla: String(r.parrilla || ""),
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
    });
  }
  return out;
}

function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}.${m}.${y.slice(2)}` : iso;
}

function rowHasData(r: MicroRow): boolean {
  return (
    (r.rtaw && r.rtaw.kind !== "empty") ||
    (r.mohos && r.mohos.kind !== "empty") ||
    r.liberado ||
    !!String(r.fechaAnalisis || "").trim()
  );
}

function computeStatus(items: MicroRow[], expectedCount: number): LoteStatus {
  const withData = items.filter(rowHasData);
  if (withData.length === 0) return "Pendiente";
  const allFilled = withData.length >= expectedCount && expectedCount > 0;
  const allLib = withData.every((r) => r.liberado);
  if (allFilled && allLib) return "Liberado";
  if (withData.some((r) => r.liberado) && !allLib) return "Liberado parcial";
  if (allLib && withData.length < expectedCount) return "Liberado parcial";
  return "En proceso";
}

function statusStyle(s: LoteStatus): { bg: string; fg: string; label: string } {
  switch (s) {
    case "Liberado":
      return { bg: "#d1fae5", fg: "#065f46", label: "Liberado" };
    case "Liberado parcial":
      return { bg: "#fef3c7", fg: "#92400e", label: "Liberado parcial" };
    case "En proceso":
      return { bg: "#dbeafe", fg: "#1e40af", label: "En proceso" };
    default:
      return { bg: "#f3f4f6", fg: "#4b5563", label: "Pendiente" };
  }
}

function buildAnalysis(items: MicroRow[]): string {
  const withData = items.filter(rowHasData);
  if (!withData.length) return "Sin resultados.";
  const fechas = [...new Set(withData.map((r) => r.fechaAnalisis).filter(Boolean))].sort();
  if (fechas.length > 1) return `Análisis en ${fechas.length} días.`;
  if (fechas.length === 1) return `Fecha de análisis: ${fmtDate(fechas[0])}.`;
  return "";
}

export default function MicroRegistroSlugPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const mod = getMicroModule(slug);

  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [vista, setVista] = useState<Vista>("lista");
  const [q, setQ] = useState("");
  const [toast, setToast] = useState("");
  const [chartLote, setChartLote] = useState<string | null>(null);
  const [showCompareChart, setShowCompareChart] = useState(false);
  const [editLote, setEditLote] = useState("");
  const [fLote, setFLote] = useState("");
  const [saveError, setSaveError] = useState("");

  const storageKey = mod?.storageKey ?? "";
  const expectedCount = mod?.parrillasDefault?.length ?? 8;
  const hasChart = (mod?.chartSeries?.length ?? 0) > 0;

  useEffect(() => {
    if (
      !storageKey ||
      mod?.kind === "prensa" ||
      mod?.slug === "torta-trozada-lima" ||
      mod?.kind === "temperatura" ||
      mod?.slug === "licor" ||
      mod?.slug === "plaguicidas" ||
      mod?.slug === "recuperaciones"
    ) {
      return;
    }
    let data = loadRows(storageKey);
    if (data.length === 0) {
      const seed = seedForSlug(slug);
      if (seed?.length) {
        data = seed;
        safeSetJSON(storageKey, data);
      }
    }
    setRows(data);
    setReady(true);
  }, [storageKey, slug, mod?.kind, mod?.slug]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const persist = useCallback(
    (next: MicroRow[]) => {
      const res = safeSetJSON(storageKey, next);
      if (!res.ok) {
        showToast(res.error || "No se pudo guardar");
        return false;
      }
      setRows(next);
      return true;
    },
    [storageKey]
  );

  const lotes = useMemo(() => {
    const map = new Map<string, MicroRow[]>();
    for (const r of rows) {
      const k = r.lote || "(sin lote)";
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(r);
    }
    const list = Array.from(map.entries()).map(([lote, items]) => {
      const sorted = [...items].sort((a, b) => a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true }));
      const withData = sorted.filter(rowHasData);
      const fechas = sorted.map((x) => x.fechaAnalisis).filter(Boolean).sort();
      const status = computeStatus(sorted, expectedCount);
      const multiDay = new Set(withData.map((r) => r.fechaAnalisis).filter(Boolean)).size > 1;
      return { lote, items: sorted, fecha: fechas[fechas.length - 1] || "", status, multiDay };
    });
    list.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.lote.localeCompare(a.lote));
    return list;
  }, [rows, expectedCount]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return lotes;
    return lotes.filter((L) => L.lote.toLowerCase().includes(t));
  }, [lotes, q]);

  const openNew = () => {
    setEditLote("");
    setFLote("");
    setSaveError("");
    setVista("editar");
  };

  const openEdit = (lote: string) => {
    setEditLote(lote);
    setFLote(lote);
    setVista("editar");
  };

  const handleSave = () => {
    if (!fLote.trim()) {
      setSaveError("Indique el lote.");
      return;
    }
    setSaveError("");
    showToast("Guardado");
    setVista("lista");
  };

  const deleteLote = (lote: string) => {
    if (!confirm(`¿Eliminar lote ${lote}?`)) return;
    if (persist(rows.filter((r) => r.lote !== lote))) showToast("Eliminado");
  };

  if (!mod) {
    return (
      <DashboardShell>
        <div className="p-8 text-center">
          <p>Módulo no encontrado.</p>
          <Link href="/dashboard/microbiologia/registros">Volver</Link>
        </div>
      </DashboardShell>
    );
  }

  if (mod.kind === "prensa") {
    return (
      <DashboardShell>
        <PrensaRegistros />
      </DashboardShell>
    );
  }

  if (mod.slug === "torta-trozada-lima") {
    return (
      <DashboardShell>
        <TrozadaLimaRegistros />
      </DashboardShell>
    );
  }

  if (mod.slug === "control-temperatura" || mod.kind === "temperatura") {
    return (
      <DashboardShell>
        <ControlTemperatura />
      </DashboardShell>
    );
  }

  if (mod.slug === "licor") {
    return (
      <DashboardShell>
        <LicorRegistros />
      </DashboardShell>
    );
  }

  if (mod.slug === "plaguicidas") {
    return (
      <DashboardShell>
        <PlaguicidasRegistros />
      </DashboardShell>
    );
  }

  if (mod.slug === "recuperaciones") {
    return (
      <DashboardShell>
        <RecuperacionesRegistros />
      </DashboardShell>
    );
  }

  if (!ready) {
    return (
      <DashboardShell>
        <div className="flex items-center justify-center min-h-[40vh]">
          <p style={{ color: "var(--md-on-surface-variant)" }}>Cargando…</p>
        </div>
      </DashboardShell>
    );
  }

  const chartItems = chartLote ? rows.filter((r) => r.lote === chartLote && rowHasData(r)) : [];

  return (
    <DashboardShell>
      <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
        <header className="sticky top-0 z-20 h-[64px] flex items-center gap-3 px-4 sm:px-6 border-b" style={{ background: "var(--md-surface-container-low)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
          <Link href="/dashboard/microbiologia/registros" className="p-2 rounded-full hover:bg-[var(--md-surface-container)]" aria-label="Volver"><ArrowLeft size={18} /></Link>
          <Microscope size={18} className="text-[var(--md-primary)] shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>{mod.title}</h1>
            <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>{mod.short}</p>
          </div>
          {vista === "lista" && (
            <>
              {hasChart && (
                <button type="button" onClick={() => setShowCompareChart(true)} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-medium border" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
                  <BarChart3 size={16} /> Comparar lotes
                </button>
              )}
              <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-medium" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>
                <Plus size={16} /> Nuevo lote
              </button>
            </>
          )}
        </header>
        <main className="max-w-[1400px] mx-auto px-3 sm:px-5 py-5">
          {vista === "lista" && (
            <>
              <div className="mb-4 relative max-w-md">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--md-on-surface-variant)" }} />
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar lote…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px]" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
              </div>
              <div className="space-y-6">
                {filtered.map((L) => {
                  const st = statusStyle(L.status);
                  return (
                    <div key={L.lote} className="flex gap-2 items-start">
                      <div className="flex-1 rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" }}>
                        <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 border-b" style={{ background: "var(--md-surface-container-low)" }}>
                          <span className="text-[13px] font-bold" style={{ color: "var(--md-primary)" }}>LOTE {L.lote}</span>
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ background: st.bg, color: st.fg }}>{st.label}</span>
                          {L.multiDay && <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: "var(--md-tertiary-container)", color: "var(--md-on-tertiary-container)" }}>Multi-día</span>}
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-[11.5px] border-collapse">
                            <thead>
                              <tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-left">F. ANÁLISIS</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-left">F. PRODUCCIÓN</th>
                                <th className="border border-slate-200/80 px-1 py-1.5 text-center">TURNO</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-center"># PARRILLA</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-right">RTAW</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-right">MOHOS</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-right">C.TOT</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-right">E.COLI</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-right">ENT.</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-right">LEV.</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-right">S.AUR.</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-left">ANALISTA</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-left">LIBERADO</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-left">LIB. POR</th>
                                <th className="border border-slate-200/80 px-1.5 py-1.5 text-left">F. LIBERAC.</th>
                              </tr>
                            </thead>
                            <tbody>
                              {L.items.map((r) => {
                                const empty = !rowHasData(r);
                                return (
                                  <tr key={r.id} style={empty ? { color: "var(--md-on-surface-variant)", background: "var(--md-surface-container-low)" } : {}}>
                                    <td className="border border-slate-200/80 px-1.5 py-1">{fmtDate(r.fechaAnalisis) || "—"}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1">{fmtDate(r.fechaProduccion) || "—"}</td>
                                    <td className="border border-slate-200/80 px-1 py-1 text-center">{r.turno || "—"}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1 text-center font-semibold">{r.parrilla || "—"}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1 text-right">{assayToDisplay(r.rtaw)}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1 text-right">{assayToDisplay(r.mohos)}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1 text-right">{assayToDisplay(r.cTotales)}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1 text-right">{assayToDisplay(r.eColi)}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1 text-right">{assayToDisplay(r.enterobacterias)}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1 text-right">{assayToDisplay(r.levaduras)}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1 text-right">{assayToDisplay(r.sAureus)}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1">{r.analista || "—"}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1">{empty ? "—" : r.liberado ? "LIBERADO" : "PEND."}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1">{r.liberadoPor || "—"}</td>
                                    <td className="border border-slate-200/80 px-1.5 py-1">{fmtDate(r.fechaLiberacion) || "—"}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0 pt-8">
                        {hasChart && (
                          <button type="button" onClick={() => setChartLote(L.lote)} className="w-10 h-10 rounded-xl border flex items-center justify-center" style={{ background: "var(--md-surface-container-lowest)" }}>
                            <BarChart3 size={18} />
                          </button>
                        )}
                        <button type="button" onClick={() => openEdit(L.lote)} className="w-10 h-10 rounded-xl border flex items-center justify-center" style={{ background: "var(--md-surface-container-lowest)" }}>
                          <Pencil size={16} />
                        </button>
                        <button type="button" onClick={() => deleteLote(L.lote)} className="w-10 h-10 rounded-xl border flex items-center justify-center" style={{ background: "var(--md-surface-container-lowest)" }}>
                          <Trash2 size={15} style={{ color: "var(--md-error)" }} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {vista === "editar" && (
            <div className="rounded-2xl border p-4" style={{ background: "var(--md-surface-container-lowest)" }}>
              <h2 className="font-semibold mb-3">{editLote ? `Editar ${editLote}` : "Nuevo lote"}</h2>
              <label className="block mb-3">
                <span className="text-[12px]">Lote</span>
                <input value={fLote} onChange={(e) => setFLote(e.target.value)} className="mt-1 w-full max-w-sm h-10 px-3 rounded-xl border" />
              </label>
              {saveError && <p className="text-[13px] mb-2" style={{ color: "var(--md-error)" }}>{saveError}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={handleSave} className="h-10 px-5 rounded-full text-[13px] font-medium" style={{ background: "var(--md-primary)", color: "var(--md-on-primary)" }}>Guardar</button>
                <button type="button" onClick={() => setVista("lista")} className="h-10 px-4 rounded-full text-[13px]">Cancelar</button>
              </div>
            </div>
          )}
        </main>

        <MicroChartPanel
          open={showCompareChart}
          onClose={() => setShowCompareChart(false)}
          title={`${mod.title} · comparar lotes`}
          rows={rows}
          modes={["lotes", "month", "range"]}
          defaultMode="lotes"
          xKey="lote"
          defaultType="bar"
        />

        {chartLote && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45" onClick={() => setChartLote(null)}>
            <div className="w-full max-w-2xl rounded-2xl border p-4" style={{ background: "var(--md-surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between mb-3">
                <h3 className="font-semibold">Lote {chartLote}</h3>
                <button type="button" onClick={() => setChartLote(null)}><X size={18} /></button>
              </div>
              <MicroLoteChart lote={chartLote} rows={chartItems} height={240} showTypeSelector />
              <p className="text-[13px] mt-3">{buildAnalysis(rows.filter((r) => r.lote === chartLote))}</p>
            </div>
          </div>
        )}
        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium" style={{ background: "var(--md-on-surface)", color: "var(--md-surface)" }}>{toast}</div>
        )}
      </div>
    </DashboardShell>
  );
}
