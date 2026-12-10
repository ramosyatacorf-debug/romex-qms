"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, notFound } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  Save,
  Microscope,
  BarChart3,
  Pencil,
  X,
} from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { getMicroModule } from "@/lib/micro-modules";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import MicroLoteChart from "@/components/MicroLoteChart";
import {
  type MicroRow,
  type AssayValue,
  type Turno,
  emptyAssay,
  assayFromInput,
  assayToDisplay,
  makeId,
} from "@/lib/micro-types";
import { seedForSlug } from "@/lib/micro-seed";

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
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

function hasAssayData(a: AssayValue | undefined): boolean {
  return !!a && a.kind !== "empty";
}

function rowHasData(r: MicroRow): boolean {
  return (
    hasAssayData(r.rtaw) ||
    hasAssayData(r.mohos) ||
    hasAssayData(r.cTotales) ||
    hasAssayData(r.eColi) ||
    r.liberado ||
    !!r.fechaAnalisis
  );
}

function computeLoteStatus(items: MicroRow[], expected: number): LoteStatus {
  const withData = items.filter(rowHasData);
  const liberados = items.filter((r) => r.liberado);

  if (withData.length === 0) return "Pendiente";

  const allExpectedFilled = withData.length >= expected && expected > 0;
  const allFilledLiberated = withData.every((r) => r.liberado);

  if (allExpectedFilled && allFilledLiberated) return "Liberado";
  if (liberados.length > 0 && allFilledLiberated) return "Liberado parcial";
  return "En proceso";
}

function statusBadge(status: LoteStatus): { label: string; bg: string; fg: string } {
  switch (status) {
    case "Liberado":
      return { label: "Liberado", bg: "#d1fae5", fg: "#065f46" };
    case "Liberado parcial":
      return { label: "Liberado parcial", bg: "#fef3c7", fg: "#92400e" };
    case "En proceso":
      return { label: "En proceso", bg: "#dbeafe", fg: "#1e40af" };
    default:
      return { label: "Pendiente", bg: "#f3f4f6", fg: "#4b5563" };
  }
}

/** Texto de análisis del lote (solo parrillas con dato). */
function buildLoteAnalysis(items: MicroRow[], expected: number): string {
  const withData = items.filter(rowHasData);
  if (withData.length === 0) {
    return "Sin resultados cargados. Complete las parrillas cuando tenga los ensayos.";
  }

  const rtawVals = withData
    .map((r) => (r.rtaw.kind === "number" ? r.rtaw.value : r.rtaw.kind === "lt" ? 0 : null))
    .filter((v): v is number => v != null);
  const mohosVals = withData
    .map((r) => (r.mohos.kind === "number" ? r.mohos.value : r.mohos.kind === "lt" ? 0 : null))
    .filter((v): v is number => v != null);

  const parts: string[] = [];

  if (rtawVals.length) {
    const min = Math.min(...rtawVals);
    const max = Math.max(...rtawVals);
    parts.push(`RTAW: rango ${min === max ? min : `${min}–${max}`} UFC/g (${rtawVals.length} parrillas).`);
  }
  if (mohosVals.length) {
    const min = Math.min(...mohosVals);
    const max = Math.max(...mohosVals);
    parts.push(`Mohos: rango ${min === max ? min : `${min}–${max}`} UFC/g.`);
  }

  const pathogenKeys = ["cTotales", "eColi", "enterobacterias", "levaduras", "sAureus"] as const;
  let allLow = true;
  for (const r of withData) {
    for (const k of pathogenKeys) {
      const a = r[k];
      if (a.kind === "number" && (a.value ?? 0) >= 10) allLow = false;
      if (a.kind === "npc") allLow = false;
    }
  }
  parts.push(
    allLow
      ? "Patógenos: todos dentro de límite (<10 o vacío)."
      : "Patógenos: revisar valores ≥10 o NPC."
  );

  const pendientes = Math.max(0, expected - withData.length);
  if (pendientes > 0) {
    parts.push(`Faltan ${pendientes} parrilla${pendientes === 1 ? "" : "s"} por completar.`);
  } else if (withData.every((r) => r.liberado)) {
    parts.push("Lote completo y liberado. Sin seguimiento pendiente.");
  } else {
    parts.push("Todas las parrillas tienen dato; falta liberar algunas.");
  }

  return parts.join(" ");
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

export default function MicroRegistrosSlugPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const mod = getMicroModule(slug);

  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [vista, setVista] = useState<Vista>("lista");
  const [q, setQ] = useState("");
  const [toast, setToast] = useState("");

  // Modal gráfico
  const [chartLote, setChartLote] = useState<string | null>(null);

  // Formulario edición / nuevo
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
  const expectedParrillas = mod?.parrillasDefault?.length ?? 8;
  const hasChart = (mod?.chartSeries?.length ?? 0) > 0;
  const unitLabel = mod?.kind === "prensa" ? "Big bag" : "Parrilla";

  useEffect(() => {
    if (!storageKey) return;
    let data = loadRows(storageKey);
    if (data.length === 0) {
      const seed = seedForSlug(slug);
      if (seed && seed.length) {
        data = seed;
        safeSetJSON(storageKey, data);
      }
    }
    setRows(data);
    setReady(true);
  }, [storageKey, slug]);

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
      const sorted = [...items].sort((a, b) =>
        a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true })
      );
      const withData = sorted.filter(rowHasData);
      const liberados = sorted.filter((x) => x.liberado).length;
      const fechas = sorted.map((x) => x.fechaAnalisis).filter(Boolean).sort();
      const status = computeLoteStatus(sorted, expectedParrillas);
      return {
        lote,
        items: sorted,
        count: sorted.length,
        withData: withData.length,
        liberados,
        pendientes: Math.max(0, expectedParrillas - withData.length),
        fecha: fechas[fechas.length - 1] || "",
        status,
      };
    });
    list.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.lote.localeCompare(a.lote));
    return list;
  }, [rows, expectedParrillas]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return lotes;
    return lotes.filter(
      (L) =>
        L.lote.toLowerCase().includes(term) ||
        L.items.some(
          (r) =>
            r.parrilla.toLowerCase().includes(term) ||
            r.analista.toLowerCase().includes(term) ||
            r.fechaAnalisis.includes(term)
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
    const byParrilla = new Map(sorted.map((r) => [r.parrilla, r]));

    const formRows: FormRow[] = (defaults.length ? defaults : sorted.map((r) => r.parrilla)).map(
      (p) => {
        const r = byParrilla.get(p);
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
      }
    );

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
    const liberacion = fLiberar ? now.slice(0, 10) : "";

    // Mantener ids existentes cuando se edita
    const existingByParrilla = new Map(
      rows.filter((r) => r.lote === (editLote || fLote.trim())).map((r) => [r.parrilla, r])
    );

    const newRows: MicroRow[] = fRows.map((fr) => {
      const prev = existingByParrilla.get(fr.parrilla);
      const hasAny =
        fr.rtaw.trim() ||
        fr.mohos.trim() ||
        (fr.cTotales.trim() && fr.cTotales.trim() !== "<10") ||
        fFechaA;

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
        fechaLiberacion: fLiberar && hasAny ? liberacion : "",
        observaciones: fObs,
        createdAt: prev?.createdAt || now,
      };
    });

    // Quitar filas viejas del mismo lote y poner las nuevas
    const others = rows.filter((r) => r.lote !== (editLote || fLote.trim()));
    const next = [...others, ...newRows];

    if (persist(next)) {
      showToast(editLote ? "Lote actualizado" : "Lote registrado");
      setVista("lista");
    }
    setSaving(false);
  };

  const deleteLote = (lote: string) => {
    if (!confirm(`¿Eliminar todo el lote ${lote}?`)) return;
    const next = rows.filter((r) => r.lote !== lote);
    if (persist(next)) showToast("Lote eliminado");
  };

  if (!mod) {
    return (
      <DashboardShell>
        <div className="p-8 text-center">
          <p className="text-[15px]" style={{ color: "var(--md-on-surface-variant)" }}>
            Módulo no encontrado.
          </p>
          <Link href="/dashboard/microbiologia/registros" className="text-[var(--md-primary)] mt-3 inline-block">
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
          <p className="text-[14px]" style={{ color: "var(--md-on-surface-variant)" }}>
            Cargando…
          </p>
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
        {/* Header */}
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
          <Microscope size={18} className="text-[var(--md-primary)] shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>
              {mod.title}
            </h1>
            <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
              {mod.short} · lotes y parrillas
            </p>
          </div>
          {vista === "lista" && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-medium text-white shrink-0"
              style={{ background: "var(--md-primary)" }}
            >
              <Plus size={16} />
              <span className="hidden sm:inline">Nuevo lote</span>
            </button>
          )}
        </header>

        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {vista === "lista" && (
            <>
              {/* Buscador */}
              <div className="relative mb-5">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--md-on-surface-variant)" }}
                />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar lote, parrilla, analista…"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px] outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                  style={{
                    background: "var(--md-surface-container-lowest)",
                    borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                    color: "var(--md-on-surface)",
                  }}
                />
              </div>

              {filtered.length === 0 ? (
                <div
                  className="rounded-2xl border p-10 text-center"
                  style={{
                    background: "var(--md-surface-container-lowest)",
                    borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                  }}
                >
                  <Microscope size={32} className="mx-auto mb-3 opacity-40" />
                  <p className="text-[15px] font-medium" style={{ color: "var(--md-on-surface)" }}>
                    {q ? "Sin resultados" : "Sin lotes registrados"}
                  </p>
                  <p className="text-[13px] mt-1" style={{ color: "var(--md-on-surface-variant)" }}>
                    {q ? "Pruebe otro término." : "Cree el primer lote para empezar."}
                  </p>
                  {!q && (
                    <button
                      type="button"
                      onClick={openNew}
                      className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-[13px] font-medium text-white"
                      style={{ background: "var(--md-primary)" }}
                    >
                      <Plus size={16} /> Nuevo lote
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {filtered.map((L) => {
                    const badge = statusBadge(L.status);
                    return (
                      <div
                        key={L.lote}
                        className="rounded-2xl border overflow-hidden"
                        style={{
                          background: "var(--md-surface-container-lowest)",
                          borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                          boxShadow: "var(--md-elevation-1)",
                        }}
                      >
                        {/* Cabecera del card */}
                        <div
                          className="flex items-center gap-3 px-4 py-3 border-b"
                          style={{
                            borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)",
                          }}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="text-[15px] font-semibold"
                                style={{ color: "var(--md-on-surface)" }}
                              >
                                LOTE {L.lote}
                              </span>
                              <span
                                className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                                style={{ background: badge.bg, color: badge.fg }}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <p
                              className="text-[12px] mt-0.5"
                              style={{ color: "var(--md-on-surface-variant)" }}
                            >
                              {L.withData}/{expectedParrillas} {unitLabel.toLowerCase()}
                              {L.liberados > 0 ? ` · ${L.liberados} liberada${L.liberados === 1 ? "" : "s"}` : ""}
                              {L.fecha ? ` · Últ. análisis ${fmtDate(L.fecha)}` : ""}
                            </p>
                          </div>

                          {/* Botones de acción */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {hasChart && (
                              <button
                                type="button"
                                onClick={() => setChartLote(L.lote)}
                                className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--md-surface-container)]"
                                title="Ver gráfico y análisis"
                                aria-label="Ver gráfico"
                              >
                                <BarChart3 size={18} style={{ color: "var(--md-primary)" }} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEdit(L.lote)}
                              className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--md-surface-container)]"
                              title="Actualizar / completar lote"
                              aria-label="Editar lote"
                            >
                              <Pencil size={17} style={{ color: "var(--md-on-surface-variant)" }} />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLote(L.lote)}
                              className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-red-50"
                              title="Eliminar lote"
                              aria-label="Eliminar"
                            >
                              <Trash2 size={16} className="text-red-500/80" />
                            </button>
                          </div>
                        </div>

                        {/* Tabla de parrillas */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-[12.5px]">
                            <thead>
                              <tr
                                className="text-left"
                                style={{ color: "var(--md-on-surface-variant)" }}
                              >
                                <th className="px-3 py-2 font-medium">{unitLabel}</th>
                                <th className="px-2 py-2 font-medium">F. análisis</th>
                                <th className="px-2 py-2 font-medium">F. prod.</th>
                                <th className="px-2 py-2 font-medium">Turno</th>
                                <th className="px-2 py-2 font-medium text-right">RTAW</th>
                                <th className="px-2 py-2 font-medium text-right">Mohos</th>
                                <th className="px-2 py-2 font-medium text-right">C.tot</th>
                                <th className="px-2 py-2 font-medium text-right">E.coli</th>
                                <th className="px-2 py-2 font-medium">Estado</th>
                              </tr>
                            </thead>
                            <tbody>
                              {L.items.map((r) => {
                                const empty = !rowHasData(r);
                                return (
                                  <tr
                                    key={r.id}
                                    className="border-t"
                                    style={{
                                      borderColor:
                                        "color-mix(in srgb, var(--md-outline-variant) 30%, transparent)",
                                      opacity: empty ? 0.55 : 1,
                                    }}
                                  >
                                    <td className="px-3 py-1.5 font-medium">{r.parrilla || "—"}</td>
                                    <td className="px-2 py-1.5">{fmtDate(r.fechaAnalisis)}</td>
                                    <td className="px-2 py-1.5">{fmtDate(r.fechaProduccion)}</td>
                                    <td className="px-2 py-1.5">{r.turno || "—"}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">
                                      {assayToDisplay(r.rtaw)}
                                    </td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">
                                      {assayToDisplay(r.mohos)}
                                    </td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">
                                      {assayToDisplay(r.cTotales)}
                                    </td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">
                                      {assayToDisplay(r.eColi)}
                                    </td>
                                    <td className="px-2 py-1.5">
                                      {empty ? (
                                        <span style={{ color: "var(--md-on-surface-variant)" }}>
                                          Pendiente
                                        </span>
                                      ) : r.liberado ? (
                                        <span className="inline-flex items-center gap-1 text-emerald-700">
                                          <CheckCircle2 size={13} /> Liberado
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-amber-700">
                                          <XCircle size={13} /> Sin liberar
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {vista === "editar" && (
            <div
              className="rounded-2xl border p-4 sm:p-5"
              style={{
                background: "var(--md-surface-container-lowest)",
                borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
              }}
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-[16px] font-semibold" style={{ color: "var(--md-on-surface)" }}>
                  {editLote ? `Actualizar lote ${editLote}` : "Nuevo lote"}
                </h2>
                <button
                  type="button"
                  onClick={() => setVista("lista")}
                  className="text-[13px] font-medium px-3 py-1.5 rounded-full hover:bg-[var(--md-surface-container)]"
                  style={{ color: "var(--md-on-surface-variant)" }}
                >
                  Cancelar
                </button>
              </div>

              <p className="text-[13px] mb-4 leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                Puede completar solo las parrillas que tenga hoy. El resto queda pendiente y podrá
                rellenarlo en otro día.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                <label className="block">
                  <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    Lote *
                  </span>
                  <input
                    value={fLote}
                    onChange={(e) => setFLote(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px] outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                    style={{
                      background: "var(--md-surface)",
                      borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                    }}
                    placeholder="Ej. 3260109"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    Fecha análisis
                  </span>
                  <input
                    type="date"
                    value={fFechaA}
                    onChange={(e) => setFFechaA(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px] outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                    style={{
                      background: "var(--md-surface)",
                      borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                    }}
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    Fecha producción
                  </span>
                  <input
                    type="date"
                    value={fFechaP}
                    onChange={(e) => setFFechaP(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px] outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                    style={{
                      background: "var(--md-surface)",
                      borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                    }}
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    Turno
                  </span>
                  <select
                    value={fTurno}
                    onChange={(e) => setFTurno(e.target.value as Turno)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px] outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                    style={{
                      background: "var(--md-surface)",
                      borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                    }}
                  >
                    <option value="I">I</option>
                    <option value="II">II</option>
                    <option value="I-II">I-II</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <label className="block">
                  <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    Analista
                  </span>
                  <input
                    value={fAnalista}
                    onChange={(e) => setFAnalista(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px] outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                    style={{
                      background: "var(--md-surface)",
                      borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                    }}
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    Observaciones
                  </span>
                  <input
                    value={fObs}
                    onChange={(e) => setFObs(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border text-[14px] outline-none focus:ring-2 focus:ring-[var(--md-primary)]/30"
                    style={{
                      background: "var(--md-surface)",
                      borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                    }}
                  />
                </label>
              </div>

              {/* Tabla de ensayos por parrilla */}
              <div className="overflow-x-auto mb-4 rounded-xl border" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
                <table className="w-full text-[12.5px]">
                  <thead>
                    <tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}>
                      <th className="px-3 py-2 text-left font-medium">{unitLabel}</th>
                      <th className="px-2 py-2 text-left font-medium">RTAW</th>
                      <th className="px-2 py-2 text-left font-medium">Mohos</th>
                      <th className="px-2 py-2 text-left font-medium">C.totales</th>
                      <th className="px-2 py-2 text-left font-medium">E.coli</th>
                      <th className="px-2 py-2 text-left font-medium">Enterob.</th>
                      <th className="px-2 py-2 text-left font-medium">Levaduras</th>
                      <th className="px-2 py-2 text-left font-medium">S.aureus</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fRows.map((fr, idx) => (
                      <tr
                        key={fr.parrilla}
                        className="border-t"
                        style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 30%, transparent)" }}
                      >
                        <td className="px-3 py-1.5 font-medium">{fr.parrilla}</td>
                        {(["rtaw", "mohos", "cTotales", "eColi", "enterobacterias", "levaduras", "sAureus"] as const).map(
                          (k) => (
                            <td key={k} className="px-1.5 py-1">
                              <input
                                value={fr[k]}
                                onChange={(e) => {
                                  const next = [...fRows];
                                  next[idx] = { ...next[idx], [k]: e.target.value };
                                  setFRows(next);
                                }}
                                className="w-full h-8 px-2 rounded-lg border text-[12.5px] outline-none focus:ring-1 focus:ring-[var(--md-primary)]/40"
                                style={{
                                  background: "var(--md-surface)",
                                  borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
                                }}
                                placeholder="—"
                              />
                            </td>
                          )
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-4 mb-4">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fLiberar}
                    onChange={(e) => setFLiberar(e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-[13px]" style={{ color: "var(--md-on-surface)" }}>
                    Marcar como liberado (parrillas con dato)
                  </span>
                </label>
                {fLiberar && (
                  <label className="inline-flex items-center gap-2">
                    <span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                      Liberado por
                    </span>
                    <input
                      value={fLiberadoPor}
                      onChange={(e) => setFLiberadoPor(e.target.value)}
                      className="h-8 px-2 rounded-lg border text-[13px] w-36"
                      style={{
                        background: "var(--md-surface)",
                        borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
                      }}
                    />
                  </label>
                )}
              </div>

              {saveError && (
                <p className="text-[13px] text-red-600 mb-3">{saveError}</p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-[13.5px] font-medium text-white disabled:opacity-60"
                  style={{ background: "var(--md-primary)" }}
                >
                  <Save size={16} />
                  {saving ? "Guardando…" : "Guardar lote"}
                </button>
                <button
                  type="button"
                  onClick={() => setVista("lista")}
                  className="h-10 px-4 rounded-full text-[13.5px] font-medium hover:bg-[var(--md-surface-container)]"
                  style={{ color: "var(--md-on-surface-variant)" }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Modal gráfico + análisis */}
        {chartLote && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.45)" }}
            onClick={() => setChartLote(null)}
          >
            <div
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-xl"
              style={{
                background: "var(--md-surface-container-lowest)",
                borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="flex items-center justify-between gap-3 px-4 py-3 border-b sticky top-0"
                style={{
                  background: "var(--md-surface-container-lowest)",
                  borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)",
                }}
              >
                <div>
                  <h3 className="text-[15px] font-semibold" style={{ color: "var(--md-on-surface)" }}>
                    Lote {chartLote}
                  </h3>
                  <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                    Gráfico RTAW / Mohos · análisis
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChartLote(null)}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--md-surface-container)]"
                  aria-label="Cerrar"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 space-y-4">
                <MicroLoteChart lote={chartLote} rows={chartItems} height={240} />

                <div
                  className="rounded-xl border px-4 py-3 text-[13.5px] leading-relaxed"
                  style={{
                    background: "#f5f0e6",
                    borderColor: "#e8dfc8",
                    color: "#3d3426",
                  }}
                >
                  <p className="font-medium mb-1 text-[12px] uppercase tracking-wide opacity-70">
                    Análisis del lote
                  </p>
                  <p>
                    {buildLoteAnalysis(
                      rows.filter((r) => r.lote === chartLote),
                      expectedParrillas
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium text-white shadow-lg"
            style={{ background: "var(--md-inverse-surface)", color: "var(--md-inverse-on-surface)" }}
          >
            {toast}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
