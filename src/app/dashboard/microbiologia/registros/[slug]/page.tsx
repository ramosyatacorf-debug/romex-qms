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
  CheckCircle2,
  XCircle,
  Save,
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

type Vista = "lista" | "editar";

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
      turno: (r.turno === "I" || r.turno === "II" || r.turno === "I-II" ? r.turno : "") as Turno,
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
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}.${m}.${y.slice(2)}` : iso;
}

function rowHasData(r: MicroRow): boolean {
  return (
    (r.rtaw && r.rtaw.kind !== "empty") ||
    (r.mohos && r.mohos.kind !== "empty") ||
    r.liberado ||
    !!r.fechaAnalisis
  );
}

interface FormRow {
  parrilla: string;
  rtaw: string;
  mohos: string;
  cTotales: string;
  eColi: string;
  enterobacterias: string;
  levaduras: string;
  sAureus: string;
}

function emptyFormRows(parrillas: string[]): FormRow[] {
  return parrillas.map((p) => ({
    parrilla: p,
    rtaw: "",
    mohos: "",
    cTotales: "<10",
    eColi: "<10",
    enterobacterias: "<10",
    levaduras: "<10",
    sAureus: "<10",
  }));
}

function buildAnalysis(items: MicroRow[], expected: number): string {
  const withData = items.filter(rowHasData);
  if (!withData.length) return "Sin resultados cargados. Complete las parrillas cuando tenga los ensayos.";
  const rtaw = withData
    .map((r) => (r.rtaw.kind === "number" ? r.rtaw.value : r.rtaw.kind === "lt" ? 0 : null))
    .filter((v): v is number => v != null);
  const mohos = withData
    .map((r) => (r.mohos.kind === "number" ? r.mohos.value : r.mohos.kind === "lt" ? 0 : null))
    .filter((v): v is number => v != null);
  const parts: string[] = [];
  if (rtaw.length) {
    const min = Math.min(...rtaw);
    const max = Math.max(...rtaw);
    parts.push(`RTAW: ${min === max ? min : `${min}–${max}`} UFC/g (${rtaw.length} parrillas).`);
  }
  if (mohos.length) {
    const min = Math.min(...mohos);
    const max = Math.max(...mohos);
    parts.push(`Mohos: ${min === max ? min : `${min}–${max}`} UFC/g.`);
  }
  const keys = ["cTotales", "eColi", "enterobacterias", "levaduras", "sAureus"] as const;
  let ok = true;
  for (const r of withData) {
    for (const k of keys) {
      const a = r[k];
      if (a.kind === "number" && (a.value ?? 0) >= 10) ok = false;
      if (a.kind === "npc") ok = false;
    }
  }
  parts.push(ok ? "Patógenos dentro de límite (<10)." : "Revisar patógenos ≥10 o NPC.");
  const pend = Math.max(0, expected - withData.length);
  if (pend > 0) parts.push(`Faltan ${pend} parrilla${pend === 1 ? "" : "s"}.`);
  else if (withData.every((r) => r.liberado)) parts.push("Lote completo y liberado.");
  else parts.push("Hay datos; faltan liberaciones.");
  return parts.join(" ");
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

  const [editLote, setEditLote] = useState("");
  const [fLote, setFLote] = useState("");
  const [fFechaA, setFFechaA] = useState("");
  const [fFechaP, setFFechaP] = useState("");
  const [fTurno, setFTurno] = useState<Turno>("I");
  const [fAnalista, setFAnalista] = useState("ZORKA");
  const [fObs, setFObs] = useState("");
  const [fRows, setFRows] = useState<FormRow[]>([]);
  const [fLiberar, setFLiberar] = useState(false);
  const [fLiberadoPor, setFLiberadoPor] = useState("NEREYDA");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const storageKey = mod?.storageKey ?? "";
  const expected = mod?.parrillasDefault?.length ?? 8;
  const hasChart = (mod?.chartSeries?.length ?? 0) > 0;

  useEffect(() => {
    if (!storageKey) return;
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
  }, [storageKey, slug]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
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
      const sorted = [...items].sort((a, b) =>
        a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true })
      );
      const withData = sorted.filter(rowHasData);
      const liberados = sorted.filter((x) => x.liberado).length;
      const fechas = sorted.map((x) => x.fechaAnalisis).filter(Boolean).sort();
      return {
        lote,
        items: sorted,
        withData: withData.length,
        liberados,
        fecha: fechas[fechas.length - 1] || "",
      };
    });
    list.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.lote.localeCompare(a.lote));
    return list;
  }, [rows]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return lotes;
    return lotes.filter(
      (L) =>
        L.lote.toLowerCase().includes(t) ||
        L.items.some(
          (r) =>
            r.parrilla.toLowerCase().includes(t) ||
            r.analista.toLowerCase().includes(t)
        )
    );
  }, [lotes, q]);

  const openNew = () => {
    setEditLote("");
    setFLote("");
    setFFechaA(new Date().toISOString().slice(0, 10));
    setFFechaP("");
    setFTurno("I");
    setFAnalista("ZORKA");
    setFObs("");
    setFLiberar(false);
    setFLiberadoPor("NEREYDA");
    setFRows(emptyFormRows(mod?.parrillasDefault ?? ["N-1", "N-2", "N-3", "N-4", "N-5", "N-6", "N-7", "N-8"]));
    setSaveError("");
    setVista("editar");
  };

  const openEdit = (lote: string) => {
    const items = rows.filter((r) => r.lote === lote);
    const sorted = [...items].sort((a, b) =>
      a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true })
    );
    const defaults = mod?.parrillasDefault ?? [];
    const byP = new Map(sorted.map((r) => [r.parrilla, r]));
    const formRows = (defaults.length ? defaults : sorted.map((r) => r.parrilla)).map((p) => {
      const r = byP.get(p);
      return {
        parrilla: p,
        rtaw: r ? assayToDisplay(r.rtaw).replace("—", "") : "",
        mohos: r ? assayToDisplay(r.mohos).replace("—", "") : "",
        cTotales: r ? assayToDisplay(r.cTotales).replace("—", "") : "<10",
        eColi: r ? assayToDisplay(r.eColi).replace("—", "") : "<10",
        enterobacterias: r ? assayToDisplay(r.enterobacterias).replace("—", "") : "<10",
        levaduras: r ? assayToDisplay(r.levaduras).replace("—", "") : "<10",
        sAureus: r ? assayToDisplay(r.sAureus).replace("—", "") : "<10",
      };
    });
    const first = sorted.find(rowHasData) || sorted[0];
    setEditLote(lote);
    setFLote(lote);
    setFFechaA(first?.fechaAnalisis?.slice(0, 10) || new Date().toISOString().slice(0, 10));
    setFFechaP(first?.fechaProduccion?.slice(0, 10) || "");
    setFTurno((first?.turno as Turno) || "I");
    setFAnalista(first?.analista || "ZORKA");
    setFObs(first?.observaciones || "");
    setFLiberar(sorted.some((r) => r.liberado));
    setFLiberadoPor(sorted.find((r) => r.liberadoPor)?.liberadoPor || "NEREYDA");
    setFRows(formRows);
    setSaveError("");
    setVista("editar");
  };

  const handleSave = () => {
    if (!fLote.trim()) {
      setSaveError("Indique el número de lote.");
      return;
    }
    setSaving(true);
    setSaveError("");
    const now = new Date().toISOString();
    const libDate = fLiberar ? now.slice(0, 10) : "";
    const existing = new Map(
      rows.filter((r) => r.lote === (editLote || fLote.trim())).map((r) => [r.parrilla, r])
    );
    const newRows: MicroRow[] = fRows.map((fr) => {
      const prev = existing.get(fr.parrilla);
      const hasAny = !!(fr.rtaw.trim() || fr.mohos.trim() || fFechaA);
      return {
        id: prev?.id || makeId(),
        fechaAnalisis: hasAny ? fFechaA : prev?.fechaAnalisis || "",
        fechaProduccion: hasAny ? fFechaP : prev?.fechaProduccion || "",
        turno: hasAny ? fTurno : prev?.turno || "",
        parrilla: fr.parrilla,
        lote: fLote.trim(),
        rtaw: assayFromInput(fr.rtaw),
        mohos: assayFromInput(fr.mohos),
        cTotales: assayFromInput(fr.cTotales),
        eColi: assayFromInput(fr.eColi),
        enterobacterias: assayFromInput(fr.enterobacterias),
        levaduras: assayFromInput(fr.levaduras),
        sAureus: assayFromInput(fr.sAureus),
        analista: hasAny ? fAnalista : prev?.analista || "",
        liberado: fLiberar && hasAny,
        liberadoPor: fLiberar && hasAny ? fLiberadoPor : "",
        fechaLiberacion: fLiberar && hasAny ? libDate : "",
        observaciones: fObs,
        createdAt: prev?.createdAt || now,
      };
    });
    const others = rows.filter((r) => r.lote !== (editLote || fLote.trim()));
    if (persist([...others, ...newRows])) {
      showToast(editLote ? "Lote actualizado" : "Lote registrado");
      setVista("lista");
    }
    setSaving(false);
  };

  const deleteLote = (lote: string) => {
    if (!confirm(`¿Eliminar todo el lote ${lote}?`)) return;
    if (persist(rows.filter((r) => r.lote !== lote))) showToast("Lote eliminado");
  };

  if (!mod) {
    return (
      <DashboardShell>
        <div className="p-8 text-center">
          <p className="text-[15px] text-slate-500">Módulo no encontrado.</p>
          <Link href="/dashboard/microbiologia/registros" className="text-blue-600 mt-3 inline-block">
            Volver a registros
          </Link>
        </div>
      </DashboardShell>
    );
  }

  if (!ready) {
    return (
      <DashboardShell>
        <div className="flex items-center justify-center min-h-[40vh]">
          <p className="text-[14px] text-slate-400">Cargando…</p>
        </div>
      </DashboardShell>
    );
  }

  const chartItems = chartLote
    ? rows.filter((r) => r.lote === chartLote && rowHasData(r))
    : [];

  return (
    <DashboardShell>
      <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
        <header
          className="sticky top-0 z-20 h-[64px] flex items-center gap-3 px-4 sm:px-6 border-b"
          style={{
            background: "var(--md-surface-container-low)",
            borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
          }}
        >
          <Link
            href="/dashboard/microbiologia/registros"
            className="p-2 rounded-full hover:bg-[var(--md-surface-container)]"
            aria-label="Volver"
          >
            <ArrowLeft size={18} />
          </Link>
          <Microscope size={18} className="text-blue-600 shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>
              {mod.title}
            </h1>
            <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
              {mod.short} · cuadros por lote
            </p>
          </div>
          {vista === "lista" && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-medium text-white shrink-0 bg-blue-600 hover:bg-blue-700"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">Nuevo lote</span>
            </button>
          )}
        </header>

        <main className="max-w-7xl mx-auto px-3 sm:px-5 py-5">
          {vista === "lista" && (
            <>
              <div className="relative mb-4 max-w-md">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar lote, parrilla, analista…"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-[14px] outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                  <Microscope size={32} className="mx-auto mb-3 text-slate-300" />
                  <p className="text-[15px] font-medium text-slate-800">
                    {q ? "Sin resultados" : "Sin lotes registrados"}
                  </p>
                  {!q && (
                    <button
                      type="button"
                      onClick={openNew}
                      className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-blue-600 text-white text-[13px] font-medium"
                    >
                      <Plus size={16} /> Nuevo lote
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  {filtered.map((L) => (
                    <div key={L.lote} className="flex gap-2 items-stretch">
                      <div className="flex-1 min-w-0 overflow-x-auto rounded-lg border border-slate-300 bg-white shadow-sm">
                        <table className="w-full text-[11.5px] border-collapse">
                          <thead>
                            <tr className="bg-slate-50 text-slate-600">
                              <th className="border border-slate-200 px-2 py-1.5 text-left font-semibold whitespace-nowrap">FECHA DE<br />ANÁLISIS</th>
                              <th className="border border-slate-200 px-2 py-1.5 text-left font-semibold whitespace-nowrap">FECHA DE<br />PRODUCCIÓN</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-center font-semibold">TURNO</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-center font-semibold whitespace-nowrap"># DE<br />PARRILLA</th>
                              <th className="border border-slate-200 px-2 py-1.5 text-center font-bold text-red-700 text-[12px]">LOTE</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-right font-semibold">RTAW</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-right font-semibold">MOHOS</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-right font-semibold">C.TOT</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-right font-semibold">E.COLI</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-right font-semibold">ENTERO.</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-right font-semibold">LEVAD.</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-right font-semibold">S.AUR.</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-left font-semibold">ANALISTA</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-left font-semibold">LIBERADO</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-left font-semibold">LIB. POR</th>
                              <th className="border border-slate-200 px-1.5 py-1.5 text-left font-semibold whitespace-nowrap">F. LIBERAC.</th>
                            </tr>
                          </thead>
                          <tbody>
                            {L.items.map((r, idx) => {
                              const empty = !rowHasData(r);
                              return (
                                <tr key={r.id} className={empty ? "text-slate-400" : "text-red-800"}>
                                  <td className="border border-slate-200 px-2 py-1 whitespace-nowrap">{fmtDate(r.fechaAnalisis)}</td>
                                  <td className="border border-slate-200 px-2 py-1 whitespace-nowrap">{fmtDate(r.fechaProduccion)}</td>
                                  <td className="border border-slate-200 px-1.5 py-1 text-center">{r.turno || "—"}</td>
                                  <td className="border border-slate-200 px-1.5 py-1 text-center font-medium">{r.parrilla || "—"}</td>
                                  {idx === 0 ? (
                                    <td className="border border-slate-200 px-2 py-1 text-center font-bold text-red-700 text-[13px] align-middle" rowSpan={L.items.length}>
                                      {L.lote}
                                    </td>
                                  ) : null}
                                  <td className="border border-slate-200 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.rtaw)}</td>
                                  <td className="border border-slate-200 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.mohos)}</td>
                                  <td className="border border-slate-200 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.cTotales)}</td>
                                  <td className="border border-slate-200 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.eColi)}</td>
                                  <td className="border border-slate-200 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.enterobacterias)}</td>
                                  <td className="border border-slate-200 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.levaduras)}</td>
                                  <td className="border border-slate-200 px-1.5 py-1 text-right tabular-nums">{assayToDisplay(r.sAureus)}</td>
                                  <td className="border border-slate-200 px-1.5 py-1">{r.analista || "—"}</td>
                                  <td className="border border-slate-200 px-1.5 py-1">
                                    {empty ? "—" : r.liberado ? (
                                      <span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium"><CheckCircle2 size={11} /> LIBERADO</span>
                                    ) : (
                                      <span className="inline-flex items-center gap-0.5 text-amber-700"><XCircle size={11} /> PEND.</span>
                                    )}
                                  </td>
                                  <td className="border border-slate-200 px-1.5 py-1">{r.liberadoPor || "—"}</td>
                                  <td className="border border-slate-200 px-1.5 py-1 whitespace-nowrap">{fmtDate(r.fechaLiberacion)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex flex-col gap-1.5 shrink-0 pt-1">
                        {hasChart && (
                          <button type="button" onClick={() => setChartLote(L.lote)} className="w-10 h-10 rounded border border-slate-300 bg-white hover:bg-blue-50 flex items-center justify-center shadow-sm" title="Ver gráfico y análisis" aria-label="Gráfico">
                            <BarChart3 size={18} className="text-slate-700" />
                          </button>
                        )}
                        <button type="button" onClick={() => openEdit(L.lote)} className="w-10 h-10 rounded border border-slate-300 bg-white hover:bg-amber-50 flex items-center justify-center shadow-sm" title="Actualizar / completar lote" aria-label="Editar">
                          <Pencil size={16} className="text-slate-700" />
                        </button>
                        <button type="button" onClick={() => deleteLote(L.lote)} className="w-10 h-10 rounded border border-slate-300 bg-white hover:bg-red-50 flex items-center justify-center shadow-sm" title="Eliminar lote" aria-label="Eliminar">
                          <Trash2 size={15} className="text-red-500" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {vista === "editar" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 max-w-4xl">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-[16px] font-semibold text-slate-900">
                  {editLote ? `Actualizar lote ${editLote}` : "Nuevo lote"}
                </h2>
                <button type="button" onClick={() => setVista("lista")} className="text-[13px] text-slate-500 hover:text-slate-800">Cancelar</button>
              </div>
              <p className="text-[13px] text-slate-500 mb-4">Puede completar solo las parrillas de hoy. El resto queda pendiente para otro día.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                <label className="block"><span className="text-[12px] text-slate-500">Lote *</span>
                  <input value={fLote} onChange={(e) => setFLote(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 text-[14px]" placeholder="Ej. 225261115" /></label>
                <label className="block"><span className="text-[12px] text-slate-500">Fecha análisis</span>
                  <input type="date" value={fFechaA} onChange={(e) => setFFechaA(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 text-[14px]" /></label>
                <label className="block"><span className="text-[12px] text-slate-500">Fecha producción</span>
                  <input type="date" value={fFechaP} onChange={(e) => setFFechaP(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 text-[14px]" /></label>
                <label className="block"><span className="text-[12px] text-slate-500">Turno</span>
                  <select value={fTurno} onChange={(e) => setFTurno(e.target.value as Turno)} className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 text-[14px]">
                    <option value="I">I</option><option value="II">II</option><option value="I-II">I-II</option>
                  </select></label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <label className="block"><span className="text-[12px] text-slate-500">Analista</span>
                  <input value={fAnalista} onChange={(e) => setFAnalista(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 text-[14px]" /></label>
                <label className="block"><span className="text-[12px] text-slate-500">Observaciones</span>
                  <input value={fObs} onChange={(e) => setFObs(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 text-[14px]" /></label>
              </div>

              <div className="overflow-x-auto mb-4 rounded-xl border border-slate-200">
                <table className="w-full text-[12.5px]">
                  <thead><tr className="bg-slate-50 text-slate-600">
                    <th className="px-3 py-2 text-left font-medium">Parrilla</th>
                    <th className="px-2 py-2 text-left font-medium">RTAW</th>
                    <th className="px-2 py-2 text-left font-medium">Mohos</th>
                    <th className="px-2 py-2 text-left font-medium">C.tot</th>
                    <th className="px-2 py-2 text-left font-medium">E.coli</th>
                    <th className="px-2 py-2 text-left font-medium">Entero.</th>
                    <th className="px-2 py-2 text-left font-medium">Levad.</th>
                    <th className="px-2 py-2 text-left font-medium">S.aur.</th>
                  </tr></thead>
                  <tbody>
                    {fRows.map((fr, idx) => (
                      <tr key={fr.parrilla} className="border-t border-slate-100">
                        <td className="px-3 py-1.5 font-medium">{fr.parrilla}</td>
                        {(["rtaw", "mohos", "cTotales", "eColi", "enterobacterias", "levaduras", "sAureus"] as const).map((k) => (
                          <td key={k} className="px-1.5 py-1">
                            <input value={fr[k]} onChange={(e) => { const next = [...fRows]; next[idx] = { ...next[idx], [k]: e.target.value }; setFRows(next); }} className="w-full h-8 px-2 rounded-lg border border-slate-200 text-[12.5px]" placeholder="—" />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-4 mb-4">
                <label className="inline-flex items-center gap-2 cursor-pointer text-[13px]">
                  <input type="checkbox" checked={fLiberar} onChange={(e) => setFLiberar(e.target.checked)} />
                  Marcar como liberado (parrillas con dato)
                </label>
                {fLiberar && (
                  <label className="inline-flex items-center gap-2 text-[13px]">
                    <span className="text-slate-500">Liberado por</span>
                    <input value={fLiberadoPor} onChange={(e) => setFLiberadoPor(e.target.value)} className="h-8 px-2 rounded-lg border border-slate-200 w-36 text-[13px]" />
                  </label>
                )}
              </div>

              {saveError && <p className="text-[13px] text-red-600 mb-3">{saveError}</p>}

              <div className="flex gap-2">
                <button type="button" onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-blue-600 text-white text-[13.5px] font-medium disabled:opacity-60">
                  <Save size={16} /> {saving ? "Guardando…" : "Guardar lote"}
                </button>
                <button type="button" onClick={() => setVista("lista")} className="h-10 px-4 rounded-full text-[13.5px] text-slate-600 hover:bg-slate-100">Cancelar</button>
              </div>
            </div>
          )}
        </main>

        {chartLote && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45" onClick={() => setChartLote(null)}>
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b sticky top-0 bg-white">
                <div>
                  <h3 className="text-[15px] font-semibold text-slate-900">Lote {chartLote}</h3>
                  <p className="text-[12px] text-slate-500">Gráfico RTAW / Mohos · análisis</p>
                </div>
                <button type="button" onClick={() => setChartLote(null)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100" aria-label="Cerrar"><X size={18} /></button>
              </div>
              <div className="p-4 space-y-4">
                <MicroLoteChart lote={chartLote} rows={chartItems} height={240} />
                <div className="rounded-xl border border-amber-200 bg-[#f5f0e6] px-4 py-3 text-[13.5px] leading-relaxed text-[#3d3426]">
                  <p className="font-medium mb-1 text-[12px] uppercase tracking-wide opacity-70">Análisis del lote</p>
                  <p>{buildAnalysis(rows.filter((r) => r.lote === chartLote), expected)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium text-white bg-slate-800 shadow-lg">{toast}</div>
        )}
      </div>
    </DashboardShell>
  );
}
