"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useParams, notFound } from "next/navigation";
import {
  ArrowLeft, Plus, Search, CheckCircle2, XCircle, Trash2, Save, Microscope, Download, RotateCcw, X,
} from "lucide-react";
import { getMicroModule } from "@/lib/micro-modules";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import MicroLoteChart from "@/components/MicroLoteChart";
import {
  type MicroRow, type AssayValue, type Turno,
  emptyAssay, assayFromInput, assayToDisplay, makeId,
} from "@/lib/micro-types";
import { seedForSlug } from "@/lib/micro-seed";

type Vista = "lista" | "detalle" | "nuevo";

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

const ASSAY_KEYS = ["rtaw", "mohos", "cTotales", "eColi", "enterobacterias", "levaduras", "sAureus"] as const;

function csvCell(v: string): string {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadMicroCsv(filename: string, items: MicroRow[], unitLabel: string) {
  const headers = [
    "Lote",
    "Fecha análisis",
    "Fecha producción",
    "Turno",
    unitLabel,
    "RTAW",
    "Mohos",
    "Coliformes totales",
    "E. coli",
    "Enterobacterias",
    "Levaduras",
    "S. aureus",
    "Analista",
    "Estado",
    "Liberado por",
    "Fecha liberación",
    "Observaciones",
  ];
  const lines = [headers.map(csvCell).join(",")];
  for (const r of items) {
    lines.push(
      [
        r.lote,
        r.fechaAnalisis,
        r.fechaProduccion,
        r.turno,
        r.parrilla,
        assayToDisplay(r.rtaw),
        assayToDisplay(r.mohos),
        assayToDisplay(r.cTotales),
        assayToDisplay(r.eColi),
        assayToDisplay(r.enterobacterias),
        assayToDisplay(r.levaduras),
        assayToDisplay(r.sAureus),
        r.analista,
        r.liberado ? "Liberado" : "Pendiente",
        r.liberadoPor,
        r.fechaLiberacion,
        r.observaciones,
      ]
        .map((c) => csvCell(String(c ?? "")))
        .join(",")
    );
  }
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function MicroRegistrosSlugPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const mod = getMicroModule(slug);

  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [vista, setVista] = useState<Vista>("lista");
  const [selectedLote, setSelectedLote] = useState("");
  const [q, setQ] = useState("");
  const [toast, setToast] = useState("");
  const [fLote, setFLote] = useState("");
  const [fFechaA, setFFechaA] = useState("");
  const [fFechaP, setFFechaP] = useState("");
  const [fTurno, setFTurno] = useState<Turno>("I");
  const [fAnalista, setFAnalista] = useState("ZORKA");
  const [fObs, setFObs] = useState("");
  const [fRows, setFRows] = useState<FormRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const storageKey = mod?.storageKey ?? "";
  const isPrensa = mod?.kind === "prensa";
  const unitLabel = isPrensa ? "Big Bag" : "Parrilla";
  const unitPlural = isPrensa ? "big bags" : "parrillas";

  useEffect(() => {
    if (!storageKey) return;
    setRows(loadRows(storageKey));
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    if (mod?.parrillasDefault?.length) {
      setFRows(
        mod.parrillasDefault.map((p) => ({
          parrilla: p,
          rtaw: "",
          mohos: "",
          cTotales: "<10",
          eColi: "<10",
          enterobacterias: "<10",
          levaduras: "<10",
          sAureus: "<10",
        }))
      );
    }
  }, [mod]);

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
      const liberados = sorted.filter((x) => x.liberado).length;
      const fechas = sorted.map((x) => x.fechaAnalisis).filter(Boolean).sort();
      return {
        lote,
        items: sorted,
        count: sorted.length,
        liberados,
        pendientes: sorted.length - liberados,
        fecha: fechas[fechas.length - 1] || "",
        analista: sorted.find((x) => x.analista)?.analista || "",
      };
    });
    list.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.lote.localeCompare(a.lote));
    return list;
  }, [rows]);

  const filteredLotes = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return lotes;
    return lotes.filter(
      (l) => l.lote.toLowerCase().includes(s) || l.analista.toLowerCase().includes(s)
    );
  }, [lotes, q]);

  const detalle = useMemo(
    () => lotes.find((l) => l.lote === selectedLote) || null,
    [lotes, selectedLote]
  );

  const stats = useMemo(() => {
    const total = rows.length;
    const liberados = rows.filter((r) => r.liberado).length;
    return { total, liberados, pendientes: total - liberados, lotes: lotes.length };
  }, [rows, lotes]);

  const openDetalle = (lote: string) => {
    setSelectedLote(lote);
    setVista("detalle");
  };

  const goNuevo = () => {
    setSaveError("");
    setFLote("");
    setFFechaA(new Date().toISOString().slice(0, 10));
    setFFechaP("");
    setFTurno("I");
    setFAnalista("ZORKA");
    setFObs("");
    if (mod?.parrillasDefault?.length) {
      setFRows(
        mod.parrillasDefault.map((p) => ({
          parrilla: p,
          rtaw: "",
          mohos: "",
          cTotales: "<10",
          eColi: "<10",
          enterobacterias: "<10",
          levaduras: "<10",
          sAureus: "<10",
        }))
      );
    }
    setVista("nuevo");
  };

  const handleSaveLote = () => {
    if (!fLote.trim()) {
      setSaveError("Indica el número de lote.");
      return;
    }
    if (!fFechaA) {
      setSaveError("Indica la fecha de análisis.");
      return;
    }
    const hasAssayData = (r: FormRow) =>
      Boolean(
        r.rtaw.trim() ||
          r.mohos.trim() ||
          [r.cTotales, r.eColi, r.enterobacterias, r.levaduras, r.sAureus].some(
            (v) => v.trim() !== "" && v.trim() !== "<10"
          )
      );
    const filled = fRows.filter((r) => r.parrilla.trim() && hasAssayData(r));
    if (filled.length === 0) {
      setSaveError(`Completa al menos una fila (${unitLabel.toLowerCase()}) con resultados.`);
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const obs = fObs.trim();
      const nuevos: MicroRow[] = filled.map((r) => ({
        id: makeId(),
        fechaAnalisis: fFechaA,
        fechaProduccion: fFechaP,
        turno: fTurno,
        parrilla: r.parrilla.trim(),
        lote: fLote.trim(),
        rtaw: assayFromInput(r.rtaw),
        mohos: assayFromInput(r.mohos),
        cTotales: assayFromInput(r.cTotales),
        eColi: assayFromInput(r.eColi),
        enterobacterias: assayFromInput(r.enterobacterias),
        levaduras: assayFromInput(r.levaduras),
        sAureus: assayFromInput(r.sAureus),
        analista: fAnalista.trim() || "—",
        liberado: false,
        liberadoPor: "",
        fechaLiberacion: "",
        observaciones: obs,
        createdAt: new Date().toISOString(),
      }));
      if (!persist([...nuevos, ...rows])) return;
      showToast(`Lote ${fLote.trim()} guardado (${nuevos.length} ${unitPlural})`);
      setSelectedLote(fLote.trim());
      setVista("detalle");
    } finally {
      setSaving(false);
    }
  };

  const liberarLote = (lote: string) => {
    const quien = window.prompt("Liberado por:", "NEREYDA");
    if (quien === null) return;
    const responsable = quien.trim() || "NEREYDA";
    const hoy = new Date().toISOString().slice(0, 10);
    const next = rows.map((r) =>
      r.lote === lote
        ? {
            ...r,
            liberado: true,
            liberadoPor: responsable,
            fechaLiberacion: r.fechaLiberacion || hoy,
          }
        : r
    );
    if (persist(next)) showToast(`Lote ${lote} liberado por ${responsable}`);
  };

  const anularLiberacion = (lote: string) => {
    if (!confirm(`¿Anular la liberación del lote ${lote}?`)) return;
    const next = rows.map((r) =>
      r.lote === lote
        ? {
            ...r,
            liberado: false,
            liberadoPor: "",
            fechaLiberacion: "",
          }
        : r
    );
    if (persist(next)) showToast(`Liberación anulada para lote ${lote}`);
  };

  const addFormRow = () => {
    const prefix = isPrensa ? "BB" : "N";
    setFRows((prev) => [
      ...prev,
      {
        parrilla: `${prefix}-${prev.length + 1}`,
        rtaw: "",
        mohos: "",
        cTotales: "<10",
        eColi: "<10",
        enterobacterias: "<10",
        levaduras: "<10",
        sAureus: "<10",
      },
    ]);
  };

  const removeFormRow = (idx: number) => {
    setFRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const deleteLote = (lote: string) => {
    if (!confirm(`¿Eliminar todas las ${unitPlural} del lote ${lote}?`)) return;
    const next = rows.filter((r) => r.lote !== lote);
    if (persist(next)) {
      showToast(`Lote ${lote} eliminado`);
      if (selectedLote === lote) {
        setSelectedLote("");
        setVista("lista");
      }
    }
  };

  const loadSeed = () => {
    if (!mod) return;
    if (rows.length > 0 && !confirm("Ya hay datos. ¿Reemplazar con ejemplos del Excel?")) return;
    const seed = seedForSlug(mod.slug);
    if (!seed) {
      showToast("No hay datos de ejemplo para este módulo");
      return;
    }
    if (persist(seed)) showToast(`Ejemplo cargado: ${seed.length} ensayos`);
  };

  if (!mod) {
    notFound();
    return null;
  }

  if (mod.kind !== "lote-parrilla" && mod.kind !== "prensa") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-4" style={{ background: "var(--md-surface)" }}>
        <p className="text-[15px] font-medium" style={{ color: "var(--md-on-surface)" }}>{mod.title}</p>
        <p className="text-[13px] text-center" style={{ color: "var(--md-on-surface-variant)" }}>
          Este tipo de registro ({mod.kind}) se habilitará en una siguiente iteración.
        </p>
        <Link href="/dashboard/microbiologia/registros" className="text-[13px] font-medium text-[var(--md-primary)]">
          Volver a registros
        </Link>
      </div>
    );
  }

  const inputCls = "w-full h-10 px-3 rounded-xl border text-[13.5px] outline-none";
  const inputStyle: CSSProperties = {
    borderColor: "color-mix(in srgb, var(--md-outline-variant) 80%, transparent)",
    background: "var(--md-surface-container-lowest)",
    color: "var(--md-on-surface)",
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header
        className="sticky top-0 z-10 flex items-center gap-2.5 px-4 py-2.5 border-b"
        style={{
          background: "var(--md-surface-container-low)",
          borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
        }}
      >
        <Link
          href={vista === "lista" ? "/dashboard/microbiologia/registros" : "#"}
          onClick={(e) => {
            if (vista !== "lista") {
              e.preventDefault();
              setVista("lista");
            }
          }}
          className="p-2 rounded-full hover:bg-[var(--md-surface-container)] shrink-0"
          aria-label="Atrás"
        >
          <ArrowLeft size={18} />
        </Link>
        <Microscope size={18} className="text-[var(--md-primary)] shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>
            {mod.title}
            {vista === "detalle" && selectedLote ? ` · ${selectedLote}` : ""}
          </h1>
        </div>
        {vista === "lista" && (
          <div className="flex items-center gap-2 shrink-0">
            {rows.length > 0 && (
              <button
                type="button"
                onClick={() => downloadMicroCsv(`romex-micro-${mod.slug}.csv`, rows, unitLabel)}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[12.5px] font-medium"
                style={{ border: "1px solid var(--md-outline)", color: "var(--md-on-surface-variant)" }}
              >
                <Download size={14} /> CSV
              </button>
            )}
            <button
              type="button"
              onClick={loadSeed}
              className="hidden sm:inline-flex h-9 px-3 rounded-full text-[12.5px] font-medium"
              style={{ border: "1px solid var(--md-outline)", color: "var(--md-primary)" }}
            >
              Ejemplo Excel
            </button>
            <button
              type="button"
              onClick={goNuevo}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-white text-[13px] font-medium"
              style={{ background: "var(--md-primary)" }}
            >
              <Plus size={15} /> Nuevo lote
            </button>
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5">
        {vista === "lista" && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
              <Kpi label="Lotes" value={stats.lotes} />
              <Kpi label="Ensayos" value={stats.total} />
              <Kpi label="Liberados" value={stats.liberados} accent="ok" />
              <Kpi label="Pendientes" value={stats.pendientes} accent="warn" />
            </div>

            <div className="relative mb-4">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar lote o analista…"
                className={`${inputCls} pl-9`}
                style={inputStyle}
                autoComplete="off"
              />
            </div>

            {!ready ? (
              <p className="py-16 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>Cargando…</p>
            ) : filteredLotes.length === 0 ? (
              <div className="flex flex-col items-center py-14">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
                  style={{ background: "var(--md-primary-container)", color: "var(--md-on-primary-container)" }}
                >
                  <Microscope size={26} />
                </div>
                <p className="text-[15px] font-medium mb-1" style={{ color: "var(--md-on-surface)" }}>
                  Sin lotes en {mod.title}
                </p>
                <p className="text-[13px] mb-5 text-center max-w-sm" style={{ color: "var(--md-on-surface-variant)" }}>
                  {mod.description}
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  <button type="button" onClick={goNuevo} className="h-10 px-5 rounded-full text-white text-[13px] font-medium" style={{ background: "var(--md-primary)" }}>
                    Registrar primer lote
                  </button>
                  <button type="button" onClick={loadSeed} className="h-10 px-5 rounded-full text-[13px] font-medium" style={{ border: "1px solid var(--md-outline)", color: "var(--md-primary)" }}>
                    Cargar ejemplo (Excel)
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredLotes.map((l) => (
                  <button
                    key={l.lote}
                    type="button"
                    onClick={() => openDetalle(l.lote)}
                    className="w-full text-left flex items-center gap-3 p-3.5 rounded-xl border transition-colors hover:bg-[var(--md-surface-container-low)]"
                    style={{
                      background: "var(--md-surface-container-lowest)",
                      borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                    }}
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 text-[12px] font-semibold"
                      style={{ background: "var(--md-primary-container)", color: "var(--md-on-primary-container)" }}
                    >
                      {l.count}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[14px] font-semibold" style={{ color: "var(--md-on-surface)" }}>{l.lote}</span>
                        {l.pendientes === 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-700">
                            <CheckCircle2 size={12} /> Liberado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-amber-700">
                            <XCircle size={12} /> {l.pendientes} pend.
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] mt-0.5 truncate" style={{ color: "var(--md-on-surface-variant)" }}>
                        {fmtDate(l.fecha)}
                        {l.analista ? ` · ${l.analista}` : ""} · {l.count} {l.count === 1 ? unitLabel.toLowerCase() : unitPlural}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {vista === "detalle" && detalle && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {detalle.pendientes > 0 && (
                <button type="button" onClick={() => liberarLote(detalle.lote)} className="h-9 px-4 rounded-full text-[13px] font-medium text-white" style={{ background: "var(--md-primary)" }}>
                  Liberar lote
                </button>
              )}
              {detalle.liberados > 0 && (
                <button
                  type="button"
                  onClick={() => anularLiberacion(detalle.lote)}
                  className="h-9 px-3.5 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5"
                  style={{ border: "1px solid var(--md-outline)", color: "var(--md-on-surface-variant)" }}
                >
                  <RotateCcw size={14} /> Anular liberación
                </button>
              )}
              <button
                type="button"
                onClick={() => downloadMicroCsv(`romex-micro-${mod.slug}-${detalle.lote}.csv`, detalle.items, unitLabel)}
                className="h-9 px-3.5 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5"
                style={{ border: "1px solid var(--md-outline)", color: "var(--md-primary)" }}
              >
                <Download size={14} /> Exportar CSV
              </button>
              <button type="button" onClick={() => deleteLote(detalle.lote)} className="h-9 px-3 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5" style={{ border: "1px solid var(--md-outline)", color: "var(--md-error)" }}>
                <Trash2 size={14} /> Eliminar
              </button>
            </div>

            {(() => {
              const libRow = detalle.items.find((x) => x.liberado && (x.liberadoPor || x.fechaLiberacion));
              const obsList = Array.from(new Set(detalle.items.map((x) => x.observaciones.trim()).filter(Boolean)));
              if (!libRow && obsList.length === 0) return null;
              return (
                <div
                  className="p-3.5 rounded-2xl border text-[12.5px] space-y-1"
                  style={{
                    background: "var(--md-surface-container-lowest)",
                    borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                  }}
                >
                  {libRow && (
                    <p style={{ color: "var(--md-on-surface)" }}>
                      <span className="font-medium text-emerald-700">Liberado</span>
                      {libRow.liberadoPor ? ` por ${libRow.liberadoPor}` : ""}
                      {libRow.fechaLiberacion ? ` · ${fmtDate(libRow.fechaLiberacion)}` : ""}
                    </p>
                  )}
                  {obsList.length > 0 && (
                    <p style={{ color: "var(--md-on-surface-variant)" }}>
                      <span className="font-medium" style={{ color: "var(--md-on-surface)" }}>Observaciones:</span>{" "}
                      {obsList.join(" · ")}
                    </p>
                  )}
                </div>
              );
            })()}

            <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
              <table className="w-full text-[12.5px] min-w-[720px]">
                <thead>
                  <tr style={{ background: "var(--md-surface-container-low)", color: "var(--md-on-surface-variant)" }}>
                    {[unitLabel, "F. aná.", "Turno", "RTAW", "Mohos", "C.tot", "E.coli", "Enterob.", "Levad.", "S.aur.", "Estado"].map((h) => (
                      <th key={h} className="text-left font-medium px-2.5 py-2.5 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {detalle.items.map((r) => (
                    <tr key={r.id} className="border-t" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)" }}>
                      <td className="px-2.5 py-2 font-medium whitespace-nowrap">{r.parrilla || "—"}</td>
                      <td className="px-2.5 py-2 whitespace-nowrap">{fmtDate(r.fechaAnalisis)}</td>
                      <td className="px-2.5 py-2">{r.turno || "—"}</td>
                      <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.rtaw)}</td>
                      <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.mohos)}</td>
                      <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.cTotales)}</td>
                      <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.eColi)}</td>
                      <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.enterobacterias)}</td>
                      <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.levaduras)}</td>
                      <td className="px-2.5 py-2 tabular-nums">{assayToDisplay(r.sAureus)}</td>
                      <td className="px-2.5 py-2 whitespace-nowrap">{r.liberado ? <span className="text-emerald-700 font-medium">Liberado</span> : <span className="text-amber-700">Pendiente</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <MicroLoteChart lote={detalle.lote} rows={detalle.items} />
          </div>
        )}

        {vista === "nuevo" && (
          <div className="space-y-4 max-w-4xl">
            <p className="text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>
              Completa el lote y los valores por {unitLabel.toLowerCase()}. Usa números, &lt;10 o NPC.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Lote *">
                <input className={inputCls} style={inputStyle} value={fLote} onChange={(e) => setFLote(e.target.value)} placeholder="Ej. 203261014" autoComplete="off" />
              </Field>
              <Field label="Analista">
                <input className={inputCls} style={inputStyle} value={fAnalista} onChange={(e) => setFAnalista(e.target.value)} autoComplete="off" />
              </Field>
              <Field label="Fecha análisis *">
                <input type="date" className={inputCls} style={inputStyle} value={fFechaA} onChange={(e) => setFFechaA(e.target.value)} />
              </Field>
              <Field label="Fecha producción">
                <input type="date" className={inputCls} style={inputStyle} value={fFechaP} onChange={(e) => setFFechaP(e.target.value)} />
              </Field>
              <Field label="Turno">
                <select className={inputCls} style={inputStyle} value={fTurno} onChange={(e) => setFTurno(e.target.value as Turno)}>
                  <option value="I">I</option>
                  <option value="II">II</option>
                  <option value="I-II">I-II</option>
                </select>
              </Field>
              <Field label="Observaciones">
                <input className={inputCls} style={inputStyle} value={fObs} onChange={(e) => setFObs(e.target.value)} placeholder="Opcional" autoComplete="off" />
              </Field>
            </div>
            <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
              <table className="w-full text-[12.5px] min-w-[660px]">
                <thead>
                  <tr style={{ background: "var(--md-surface-container-low)", color: "var(--md-on-surface-variant)" }}>
                    <th className="text-left font-medium px-2 py-2">{unitLabel}</th>
                    {["RTAW", "Mohos", "C.tot", "E.coli", "Enterob.", "Levad.", "S.aur."].map((h) => (
                      <th key={h} className="text-left font-medium px-1 py-2">{h}</th>
                    ))}
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {fRows.map((r, i) => (
                    <tr key={i} className="border-t" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)" }}>
                      <td className="px-1 py-1">
                        <input className="w-full h-9 px-2 rounded-lg border text-[12.5px] outline-none font-medium" style={inputStyle} value={r.parrilla} onChange={(e) => { const next = [...fRows]; next[i] = { ...next[i], parrilla: e.target.value }; setFRows(next); }} />
                      </td>
                      {ASSAY_KEYS.map((key) => (
                        <td key={key} className="px-1 py-1">
                          <input className="w-full h-9 px-2 rounded-lg border text-[12.5px] outline-none" style={inputStyle} value={r[key]} onChange={(e) => { const next = [...fRows]; next[i] = { ...next[i], [key]: e.target.value }; setFRows(next); }} placeholder="0 o <10" />
                        </td>
                      ))}
                      <td className="px-1 py-1 text-center">
                        {fRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeFormRow(i)}
                            className="p-1.5 rounded-lg opacity-60 hover:opacity-100"
                            title="Quitar fila"
                            aria-label="Quitar fila"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <button
                type="button"
                onClick={addFormRow}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[12.5px] font-medium"
                style={{ border: "1px solid var(--md-outline)", color: "var(--md-primary)" }}
              >
                <Plus size={14} /> Agregar {unitLabel.toLowerCase()}
              </button>
            </div>
            {saveError && (
              <p className="text-[13px] px-3 py-2 rounded-lg" style={{ background: "var(--md-error-container)", color: "var(--md-on-error-container)" }}>{saveError}</p>
            )}
            <div className="flex gap-2">
              <button type="button" disabled={saving} onClick={handleSaveLote} className="inline-flex items-center gap-2 h-10 px-5 rounded-full text-white text-[13px] font-medium disabled:opacity-50" style={{ background: "var(--md-primary)" }}>
                <Save size={15} /> {saving ? "Guardando…" : "Guardar lote"}
              </button>
              <button type="button" onClick={() => setVista("lista")} className="h-10 px-4 rounded-full text-[13px] font-medium" style={{ border: "1px solid var(--md-outline)", color: "var(--md-on-surface-variant)" }}>Cancelar</button>
            </div>
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium shadow-lg max-w-[90vw] text-center" style={{ background: "var(--md-on-surface)", color: "var(--md-surface)" }} role="status">{toast}</div>
      )}
    </div>
  );
}

function Kpi({ label, value, accent }: { label: string; value: number; accent?: "ok" | "warn" }) {
  const color = accent === "ok" ? "#047857" : accent === "warn" ? "#b45309" : "var(--md-on-surface)";
  return (
    <div className="p-3 rounded-2xl border" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
      <p className="text-[22px] font-semibold leading-none" style={{ color }}>{value.toLocaleString()}</p>
      <p className="text-[11.5px] mt-1" style={{ color: "var(--md-on-surface-variant)" }}>{label}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>{label}</label>
      {children}
    </div>
  );
}
