"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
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
  BarChart2,
  RefreshCw,
  CalendarDays,
} from "lucide-react";
import { getMicroModule, MICRO_MODULES } from "@/lib/micro-modules";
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

type Vista = "lista" | "nuevo" | "actualizar";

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
const ASSAY_LABELS: Record<(typeof ASSAY_KEYS)[number], string> = {
  rtaw: "RTAW",
  mohos: "Mohos",
  cTotales: "C.Tot",
  eColi: "E.Coli",
  enterobacterias: "Enterob.",
  levaduras: "Levad.",
  sAureus: "S.Aur.",
};

function defaultFormRows(parrillas: string[]): FormRow[] {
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
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [toast, setToast] = useState("");
  const [chartLote, setChartLote] = useState<string | null>(null);

  const [fLote, setFLote] = useState("");
  const [fFechaA, setFFechaA] = useState("");
  const [fFechaP, setFFechaP] = useState("");
  const [fTurno, setFTurno] = useState<Turno>("I");
  const [fAnalista, setFAnalista] = useState("ZORKA");
  const [fRows, setFRows] = useState<FormRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [editMode, setEditMode] = useState(false);

  const storageKey = mod?.storageKey ?? "";

  useEffect(() => {
    if (!storageKey) return;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      setRows(loadRows(storageKey));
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
    if (mod?.parrillasDefault?.length) setFRows(defaultFormRows(mod.parrillasDefault));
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
      const sorted = [...items].sort((a, b) => {
        const d = b.fechaAnalisis.localeCompare(a.fechaAnalisis);
        if (d !== 0) return d;
        return a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true });
      });
      const liberados = sorted.filter((x) => x.liberado).length;
      const fechas = sorted.map((x) => x.fechaAnalisis).filter(Boolean).sort();
      const ultimaFecha = fechas[fechas.length - 1] || "";
      const delDia = sorted.filter((x) => x.fechaAnalisis === ultimaFecha);
      const delDiaSorted = [...delDia].sort((a, b) =>
        a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true })
      );
      return {
        lote,
        items: sorted,
        delDia: delDiaSorted,
        count: sorted.length,
        liberados,
        pendientes: sorted.length - liberados,
        fecha: ultimaFecha,
        fechaMin: fechas[0] || "",
        analista: sorted.find((x) => x.analista)?.analista || "",
        fechasUnicas: Array.from(new Set(fechas)),
      };
    });
    list.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.lote.localeCompare(a.lote));
    return list;
  }, [rows]);

  const filteredLotes = useMemo(() => {
    let list = lotes;
    const s = q.trim().toLowerCase();
    if (s) {
      list = list.filter(
        (l) => l.lote.toLowerCase().includes(s) || l.analista.toLowerCase().includes(s)
      );
    }
    if (fechaDesde) {
      list = list.filter((l) => l.fecha >= fechaDesde || l.fechaMin >= fechaDesde);
    }
    if (fechaHasta) {
      list = list.filter((l) => l.fecha <= fechaHasta || l.fechaMin <= fechaHasta);
    }
    return list;
  }, [lotes, q, fechaDesde, fechaHasta]);

  const goNuevo = () => {
    setSaveError("");
    setEditMode(false);
    setFLote("");
    setFFechaA(new Date().toISOString().slice(0, 10));
    setFFechaP("");
    setFTurno("I");
    setFAnalista("ZORKA");
    if (mod?.parrillasDefault?.length) setFRows(defaultFormRows(mod.parrillasDefault));
    setVista("nuevo");
  };

  const goActualizar = (lote: string) => {
    setSaveError("");
    setEditMode(true);
    setFLote(lote);
    setFFechaA(new Date().toISOString().slice(0, 10));
    const existing = rows.filter((r) => r.lote === lote);
    const last = existing[0];
    setFFechaP(last?.fechaProduccion || "");
    setFTurno((last?.turno as Turno) || "I");
    setFAnalista(last?.analista || "ZORKA");
    if (mod?.parrillasDefault?.length) setFRows(defaultFormRows(mod.parrillasDefault));
    setVista("actualizar");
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
    const filled = fRows.filter((r) => r.rtaw.trim() || r.mohos.trim() || r.parrilla);
    if (filled.length === 0) {
      setSaveError("Completa al menos una parrilla.");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const lote = fLote.trim();
      let next = [...rows];
      const nuevos: MicroRow[] = filled.map((r) => ({
        id: makeId(),
        fechaAnalisis: fFechaA,
        fechaProduccion: fFechaP,
        turno: fTurno,
        parrilla: r.parrilla,
        lote,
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
        observaciones: "",
        createdAt: new Date().toISOString(),
      }));

      if (editMode) {
        const parrillas = new Set(nuevos.map((n) => n.parrilla));
        next = next.filter(
          (r) => !(r.lote === lote && r.fechaAnalisis === fFechaA && parrillas.has(r.parrilla))
        );
        next = [...nuevos, ...next];
      } else {
        next = [...nuevos, ...next];
      }

      if (!persist(next)) return;
      showToast(
        editMode
          ? `Lote ${lote} actualizado (${nuevos.length} parrillas · ${fmtDate(fFechaA)})`
          : `Lote ${lote} guardado (${nuevos.length} parrillas)`
      );
      setVista("lista");
    } finally {
      setSaving(false);
    }
  };

  const liberarLote = (lote: string) => {
    const quien = window.prompt("Liberado por:", "NEREYDA") || "NEREYDA";
    const hoy = new Date().toISOString().slice(0, 10);
    const next = rows.map((r) =>
      r.lote === lote
        ? {
            ...r,
            liberado: true,
            liberadoPor: quien.trim() || "NEREYDA",
            fechaLiberacion: r.fechaLiberacion || hoy,
          }
        : r
    );
    if (persist(next)) showToast(`Lote ${lote} liberado por ${quien}`);
  };

  const deleteLote = (lote: string) => {
    if (!confirm(`¿Eliminar todas las parrillas del lote ${lote}?`)) return;
    const next = rows.filter((r) => r.lote !== lote);
    if (persist(next)) {
      showToast(`Lote ${lote} eliminado`);
      if (chartLote === lote) setChartLote(null);
    }
  };

  const anularLiberacion = (lote: string) => {
    if (!confirm(`¿Anular la liberación del lote ${lote}?`)) return;
    const next = rows.map((r) =>
      r.lote === lote ? { ...r, liberado: false, liberadoPor: "", fechaLiberacion: "" } : r
    );
    if (persist(next)) showToast(`Liberación del lote ${lote} anulada`);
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
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-3 px-4"
        style={{ background: "var(--md-surface)" }}
      >
        <p className="text-[15px] font-medium" style={{ color: "var(--md-on-surface)" }}>
          {mod.title}
        </p>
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
    <div className="min-h-screen flex" style={{ background: "var(--md-surface)" }}>
      <aside
        className="hidden md:flex w-[200px] shrink-0 flex-col border-r"
        style={{
          background: "var(--md-surface-container-lowest)",
          borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
        }}
      >
        <div className="px-3 py-3 border-b" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
          <Link
            href="/dashboard/microbiologia/registros"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium"
            style={{ color: "var(--md-primary)" }}
          >
            <ArrowLeft size={15} /> Registros
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {MICRO_MODULES.map((m) => {
            const active = m.slug === slug;
            const href = m.ready ? `/dashboard/microbiologia/registros/${m.slug}` : "#";
            return (
              <Link
                key={m.slug}
                href={href}
                onClick={(e) => {
                  if (!m.ready) {
                    e.preventDefault();
                    showToast(`${m.title} estará disponible próximamente`);
                  }
                }}
                className={`block px-3 py-2.5 text-[13px] font-medium border-l-[3px] transition-colors ${
                  active ? "" : "hover:bg-[var(--md-surface-container-low)]"
                }`}
                style={{
                  borderColor: active ? "var(--md-primary)" : "transparent",
                  background: active ? "var(--md-primary-container)" : "transparent",
                  color: active
                    ? "var(--md-on-primary-container)"
                    : m.ready
                      ? "var(--md-on-surface)"
                      : "var(--md-on-surface-variant)",
                  opacity: m.ready ? 1 : 0.65,
                }}
              >
                {m.title}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="sticky top-0 z-10 flex items-center gap-2.5 px-4 py-2.5 border-b"
          style={{
            background: "var(--md-surface-container-low)",
            borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
          }}
        >
          <Link
            href="/dashboard/microbiologia/registros"
            className="md:hidden p-2 rounded-full hover:bg-[var(--md-surface-container)]"
            aria-label="Volver"
          >
            <ArrowLeft size={18} />
          </Link>
          <Microscope size={18} className="text-[var(--md-primary)] shrink-0" />
          <div className="min-w-0">
            <h1 className="text-[15px] sm:text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>
              Registro de {mod.title}
            </h1>
          </div>
          {vista === "lista" && (
            <div className="ml-auto flex items-center gap-2">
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

        <main className="flex-1 px-4 sm:px-6 py-5 max-w-5xl w-full mx-auto">
          {vista === "lista" && (
            <>
              <div className="mb-5">
                <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-tight mb-1" style={{ color: "var(--md-on-surface)" }}>
                  Bienvenido al registro de {mod.title.toLowerCase()}
                </h2>
                <p className="text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>
                  Cada lote es un cuadro. Usa el botón de gráfico o actualiza datos día a día (un lote no se completa en un solo día).
                </p>
              </div>

              <div className="flex flex-wrap items-end gap-2.5 mb-5">
                <div className="relative flex-1 min-w-[140px] max-w-[220px]">
                  <label className="block text-[11px] font-medium mb-1" style={{ color: "var(--md-on-surface-variant)" }}>
                    Lote
                  </label>
                  <Search size={14} className="absolute left-3 bottom-3 opacity-50 pointer-events-none" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Buscar lote…"
                    className={`${inputCls} pl-8 h-9`}
                    style={inputStyle}
                    autoComplete="off"
                  />
                </div>
                <div className="w-[140px]">
                  <label className="block text-[11px] font-medium mb-1" style={{ color: "var(--md-on-surface-variant)" }}>
                    Desde
                  </label>
                  <input type="date" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} className={`${inputCls} h-9`} style={inputStyle} />
                </div>
                <div className="w-[140px]">
                  <label className="block text-[11px] font-medium mb-1" style={{ color: "var(--md-on-surface-variant)" }}>
                    Hasta
                  </label>
                  <input type="date" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} className={`${inputCls} h-9`} style={inputStyle} />
                </div>
                <button
                  type="button"
                  onClick={goNuevo}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-white text-[13px] font-medium"
                  style={{ background: "var(--md-primary)" }}
                >
                  <Plus size={15} /> Nuevo lote
                </button>
              </div>

              {!ready ? (
                <p className="py-16 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>
                  Cargando…
                </p>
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
                <div className="space-y-4">
                  {filteredLotes.map((l) => {
                    const showChart = chartLote === l.lote;
                    const allLiberado = l.pendientes === 0;
                    return (
                      <div key={l.lote} className="flex gap-2 items-stretch">
                        <div
                          className="flex-1 min-w-0 rounded-2xl border overflow-hidden"
                          style={{
                            background: "var(--md-surface-container-lowest)",
                            borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
                          }}
                        >
                          <div
                            className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 border-b"
                            style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}
                          >
                            <span className="text-[14px] font-semibold" style={{ color: "var(--md-on-surface)" }}>
                              Lote {l.lote}
                            </span>
                            <span className="text-[12px] inline-flex items-center gap-1" style={{ color: "var(--md-on-surface-variant)" }}>
                              <CalendarDays size={12} /> {fmtDate(l.fecha)}
                              {l.fechasUnicas.length > 1 && (
                                <span className="text-[11px] opacity-80">· {l.fechasUnicas.length} días de carga</span>
                              )}
                            </span>
                            {allLiberado ? (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-700 ml-auto">
                                <CheckCircle2 size={12} /> Liberado
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-amber-700 ml-auto">
                                <XCircle size={12} /> Pendiente
                              </span>
                            )}
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-[12px]">
                              <thead>
                                <tr style={{ background: "var(--md-surface-container-low)", color: "var(--md-on-surface-variant)" }}>
                                  <th className="text-left font-medium px-3 py-2">Parrilla</th>
                                  <th className="text-right font-medium px-2 py-2">RTAW</th>
                                  <th className="text-right font-medium px-2 py-2">Mohos</th>
                                  <th className="text-right font-medium px-2 py-2 hidden sm:table-cell">C.Tot</th>
                                  <th className="text-right font-medium px-2 py-2 hidden md:table-cell">E.Coli</th>
                                  <th className="text-left font-medium px-2 py-2 hidden lg:table-cell">Analista</th>
                                </tr>
                              </thead>
                              <tbody>
                                {(l.delDia.length ? l.delDia : l.items.slice(0, 8)).map((r) => (
                                  <tr
                                    key={r.id}
                                    className="border-t"
                                    style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 35%, transparent)" }}
                                  >
                                    <td className="px-3 py-1.5 font-medium" style={{ color: "var(--md-on-surface)" }}>
                                      {r.parrilla || "—"}
                                    </td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">{assayToDisplay(r.rtaw)}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">{assayToDisplay(r.mohos)}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums hidden sm:table-cell">{assayToDisplay(r.cTotales)}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums hidden md:table-cell">{assayToDisplay(r.eColi)}</td>
                                    <td className="px-2 py-1.5 hidden lg:table-cell" style={{ color: "var(--md-on-surface-variant)" }}>
                                      {r.analista || "—"}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          <div
                            className="flex flex-wrap items-center gap-2 px-3 py-2 border-t text-[11.5px]"
                            style={{
                              borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)",
                              color: "var(--md-on-surface-variant)",
                            }}
                          >
                            <span>
                              {l.count} ensayo{l.count !== 1 ? "s" : ""} · {l.liberados} liberados
                            </span>
                            <div className="ml-auto flex gap-1">
                              {!allLiberado ? (
                                <button
                                  type="button"
                                  onClick={() => liberarLote(l.lote)}
                                  className="h-7 px-2.5 rounded-lg text-[11.5px] font-medium text-emerald-700 hover:bg-emerald-50"
                                >
                                  Liberar
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => anularLiberacion(l.lote)}
                                  className="h-7 px-2.5 rounded-lg text-[11.5px] font-medium text-amber-700 hover:bg-amber-50"
                                >
                                  Anular lib.
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => deleteLote(l.lote)}
                                className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                                title="Eliminar lote"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>

                          {showChart && (
                            <div className="px-3 pb-3 pt-1 border-t" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)" }}>
                              <MicroLoteChart items={l.items} series={mod.chartSeries} title={`Lote ${l.lote}`} />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-1.5 shrink-0 justify-start pt-1">
                          <button
                            type="button"
                            onClick={() => setChartLote(showChart ? null : l.lote)}
                            className="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors"
                            style={{
                              background: showChart ? "var(--md-primary-container)" : "var(--md-surface-container-lowest)",
                              borderColor: "color-mix(in srgb, var(--md-outline-variant) 60%, transparent)",
                              color: showChart ? "var(--md-on-primary-container)" : "var(--md-primary)",
                            }}
                            title="Mostrar gráfico RTAW / Mohos"
                            aria-label="Gráfico"
                          >
                            <BarChart2 size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => goActualizar(l.lote)}
                            className="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors hover:bg-[var(--md-surface-container-low)]"
                            style={{
                              background: "var(--md-surface-container-lowest)",
                              borderColor: "color-mix(in srgb, var(--md-outline-variant) 60%, transparent)",
                              color: "var(--md-primary)",
                            }}
                            title="Actualizar datos (carga diaria del mismo lote)"
                            aria-label="Actualizar datos"
                          >
                            <RefreshCw size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {(vista === "nuevo" || vista === "actualizar") && (
            <div className="max-w-3xl space-y-4">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setVista("lista")} className="p-2 rounded-full hover:bg-[var(--md-surface-container)]" aria-label="Volver">
                  <ArrowLeft size={18} />
                </button>
                <h2 className="text-[16px] font-medium" style={{ color: "var(--md-on-surface)" }}>
                  {vista === "actualizar" ? `Actualizar lote ${fLote}` : "Nuevo lote"}
                </h2>
              </div>
              {vista === "actualizar" && (
                <p className="text-[13px] px-3 py-2 rounded-xl" style={{ background: "var(--md-primary-container)", color: "var(--md-on-primary-container)" }}>
                  Carga diaria: agrega o corrige parrillas de este lote en la fecha de análisis indicada. No borra días anteriores.
                </p>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field label="Lote *">
                  <input
                    value={fLote}
                    onChange={(e) => setFLote(e.target.value)}
                    disabled={editMode}
                    className={inputCls}
                    style={{ ...inputStyle, opacity: editMode ? 0.75 : 1 }}
                    placeholder="N° de lote"
                  />
                </Field>
                <Field label="Fecha análisis *">
                  <input type="date" value={fFechaA} onChange={(e) => setFFechaA(e.target.value)} className={inputCls} style={inputStyle} />
                </Field>
                <Field label="Fecha producción">
                  <input type="date" value={fFechaP} onChange={(e) => setFFechaP(e.target.value)} className={inputCls} style={inputStyle} />
                </Field>
                <Field label="Turno">
                  <select value={fTurno} onChange={(e) => setFTurno(e.target.value as Turno)} className={inputCls} style={inputStyle}>
                    <option value="I">I</option>
                    <option value="II">II</option>
                    <option value="I-II">I-II</option>
                    <option value="">—</option>
                  </select>
                </Field>
                <Field label="Analista">
                  <input value={fAnalista} onChange={(e) => setFAnalista(e.target.value)} className={inputCls} style={inputStyle} />
                </Field>
              </div>

              <div className="overflow-x-auto rounded-2xl border" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
                <table className="w-full text-[12.5px]">
                  <thead>
                    <tr style={{ background: "var(--md-surface-container-low)", color: "var(--md-on-surface-variant)" }}>
                      <th className="text-left font-medium px-3 py-2">Parrilla</th>
                      {ASSAY_KEYS.map((k) => (
                        <th key={k} className="text-left font-medium px-2 py-2">
                          {ASSAY_LABELS[k]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {fRows.map((r, i) => (
                      <tr key={r.parrilla} className="border-t" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 35%, transparent)" }}>
                        <td className="px-3 py-1.5 font-medium whitespace-nowrap">{r.parrilla}</td>
                        {ASSAY_KEYS.map((key) => (
                          <td key={key} className="px-1 py-1">
                            <input
                              className="w-full h-9 px-2 rounded-lg border text-[12.5px] outline-none"
                              style={inputStyle}
                              value={r[key]}
                              onChange={(e) => {
                                const next = [...fRows];
                                next[i] = { ...next[i], [key]: e.target.value };
                                setFRows(next);
                              }}
                              placeholder="0 o <10"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {saveError && (
                <p className="text-[13px] px-3 py-2 rounded-lg" style={{ background: "var(--md-error-container)", color: "var(--md-on-error-container)" }}>
                  {saveError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveLote}
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-full text-white text-[13px] font-medium disabled:opacity-50"
                  style={{ background: "var(--md-primary)" }}
                >
                  <Save size={15} /> {saving ? "Guardando…" : editMode ? "Guardar actualización" : "Guardar lote"}
                </button>
                <button
                  type="button"
                  onClick={() => setVista("lista")}
                  className="h-10 px-4 rounded-full text-[13px] font-medium"
                  style={{ border: "1px solid var(--md-outline)", color: "var(--md-on-surface-variant)" }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium shadow-lg max-w-[90vw] text-center"
          style={{ background: "var(--md-on-surface)", color: "var(--md-surface)" }}
          role="status"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>
        {label}
      </label>
      {children}
    </div>
  );
}
