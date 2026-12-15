"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Plus, Search, Trash2, Save, Gauge, X, Pencil, CheckCircle2, BarChart3,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import type { MicroRow, PrensaTipo, Turno } from "@/lib/micro-types";
import { assayFromInput, assayToDisplay, emptyAssay, makeId } from "@/lib/micro-types";
import { seedForSlug } from "@/lib/micro-seed";
import MicroChartPanel from "@/components/MicroChartPanel";

const STORAGE_KEY = "romex_micro_prensa";
const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}.${m}.${y.slice(2)}` : iso;
}
function monthKey(iso: string): string {
  return iso && iso.length >= 7 ? iso.slice(0, 7) : "";
}
function monthLabel(key: string): string {
  if (!key || key.length < 7) return "Sin fecha";
  const [y, m] = key.split("-");
  return `${MESES[Number(m) - 1] || m} ${y}`;
}

function loadRows(): MicroRow[] {
  const raw = safeGetJSON<unknown>(STORAGE_KEY, []);
  if (!Array.isArray(raw)) return [];
  const out: MicroRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const av = (v: unknown) => {
      if (v && typeof v === "object" && "kind" in (v as object)) return v as MicroRow["rtaw"];
      if (typeof v === "number") return { kind: "number" as const, value: v };
      if (typeof v === "string") return assayFromInput(v);
      return emptyAssay();
    };
    out.push({
      id: String(r.id || makeId()),
      fechaAnalisis: String(r.fechaAnalisis || ""),
      fechaProduccion: String(r.fechaProduccion || ""),
      turno: (r.turno as Turno) || "",
      parrilla: String(r.parrilla || r.numBigBag || ""),
      lote: String(r.lote || r.codigoBigBag || ""),
      rtaw: av(r.rtaw), mohos: av(r.mohos), cTotales: av(r.cTotales),
      eColi: av(r.eColi), enterobacterias: av(r.enterobacterias),
      levaduras: av(r.levaduras), sAureus: av(r.sAureus),
      analista: String(r.analista || ""), liberado: Boolean(r.liberado),
      liberadoPor: String(r.liberadoPor || ""), fechaLiberacion: String(r.fechaLiberacion || ""),
      observaciones: String(r.observaciones || ""),
      createdAt: String(r.createdAt || new Date().toISOString()),
      codigoBigBag: String(r.codigoBigBag || ""), numBigBag: String(r.numBigBag || ""),
      numPrensa: String(r.numPrensa || ""), tiempo: String(r.tiempo || ""),
      presion: String(r.presion || ""), bar: String(r.bar || ""),
      origen: String(r.origen || ""), tipoPrensa: (r.tipoPrensa as PrensaTipo) || "",
    });
  }
  return out;
}

export default function PrensaRegistros() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");
  const [showChart, setShowChart] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let data = loadRows();
    if (data.length === 0) {
      const seed = seedForSlug("prensa");
      if (seed?.length) { data = seed; safeSetJSON(STORAGE_KEY, data); }
    }
    setRows(data);
    setReady(true);
    const keys = Array.from(new Set(data.map((r) => monthKey(r.fechaAnalisis)).filter(Boolean))).sort().reverse();
    if (keys[0]) setMonth(keys[0]);
  }, []);

  const months = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) {
      const k = monthKey(r.fechaAnalisis);
      if (k) map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [rows]);

  const filtered = useMemo(() => {
    let list = rows;
    if (month) list = list.filter((r) => monthKey(r.fechaAnalisis) === month);
    const t = q.trim().toLowerCase();
    if (t) {
      list = list.filter((r) =>
        (r.codigoBigBag || "").toLowerCase().includes(t) ||
        (r.numBigBag || "").toLowerCase().includes(t) ||
        (r.origen || "").toLowerCase().includes(t) ||
        (r.analista || "").toLowerCase().includes(t)
      );
    }
    return [...list].sort((a, b) => (b.fechaAnalisis || "").localeCompare(a.fechaAnalisis || ""));
  }, [rows, month, q]);

  if (!ready) return <div className="p-8 text-center">Cargando…</div>;

  return (
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header className="sticky top-0 z-20 h-[64px] flex items-center gap-3 px-4 sm:px-6 border-b" style={{ background: "var(--md-surface-container-low)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
        <Link href="/dashboard/microbiologia/registros" className="p-2 rounded-full hover:bg-[var(--md-surface-container)]"><ArrowLeft size={18} /></Link>
        <Gauge size={18} className="text-[var(--md-primary)]" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[16px] font-medium truncate">Prensa</h1>
          <p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Big bag · # prensa · UFC · por mes</p>
        </div>
        <button type="button" onClick={() => setShowChart(true)} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-medium border" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
          <BarChart3 size={16} /><span className="hidden sm:inline">Gráfico</span>
        </button>
      </header>

      <main className="max-w-[1600px] mx-auto px-3 sm:px-5 py-5">
        <div className="mb-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setMonth("")} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={!month ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>Todos ({rows.length})</button>
          {months.map(([k, n]) => (
            <button key={k} type="button" onClick={() => setMonth(k)} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={month === k ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)", borderColor: "transparent" } : { borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>{monthLabel(k)} · {n}</button>
          ))}
        </div>

        <div className="relative mb-4 max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--md-on-surface-variant)" }} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar big bag, origen…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px]" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }} />
        </div>

        <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-[11.5px] border-collapse">
              <thead>
                <tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}>
                  <th className="border px-1.5 py-2 text-left">F. ANÁLISIS</th>
                  <th className="border px-1.5 py-2 text-left">CÓD. BIG BAG</th>
                  <th className="border px-1.5 py-2 text-right"># BIG BAG</th>
                  <th className="border px-1 py-2 text-center"># PRENSA</th>
                  <th className="border px-1.5 py-2 text-left">ORIGEN</th>
                  <th className="border px-1.5 py-2 text-right">RTAW</th>
                  <th className="border px-1.5 py-2 text-right">MOHOS</th>
                  <th className="border px-1.5 py-2 text-left">ANALISTA</th>
                  <th className="border px-1.5 py-2 text-left">LIBERADO</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={9} className="px-4 py-12 text-center text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>Sin registros{month ? ` en ${monthLabel(month)}` : ""}.</td></tr>
                ) : filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="border px-1.5 py-1">{fmtDate(r.fechaAnalisis)}</td>
                    <td className="border px-1.5 py-1 font-medium">{r.codigoBigBag || "—"}</td>
                    <td className="border px-1.5 py-1 text-right">{r.numBigBag || "—"}</td>
                    <td className="border px-1 py-1 text-center">{r.numPrensa || "—"}</td>
                    <td className="border px-1.5 py-1">{r.origen || "—"}</td>
                    <td className="border px-1.5 py-1 text-right">{assayToDisplay(r.rtaw)}</td>
                    <td className="border px-1.5 py-1 text-right">{assayToDisplay(r.mohos)}</td>
                    <td className="border px-1.5 py-1">{r.analista || "—"}</td>
                    <td className="border px-1.5 py-1">{r.liberado ? "LIBERADO" : "PEND."}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <MicroChartPanel
        open={showChart}
        onClose={() => setShowChart(false)}
        title="Prensa · RTAW / Mohos"
        rows={rows}
        modes={["range", "month", "lotes"]}
        defaultMode="month"
        xKey="fecha"
        defaultType="bar"
      />

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium" style={{ background: "var(--md-on-surface)", color: "var(--md-surface)" }}>{toast}</div>}
    </div>
  );
}
