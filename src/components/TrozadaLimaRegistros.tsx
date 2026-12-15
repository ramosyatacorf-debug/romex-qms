"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Beaker, BarChart3, CheckCircle2 } from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import type { DilucionNivel, MicroRow } from "@/lib/micro-types";
import { assayFromInput, assayToDisplay, emptyAssay, makeId } from "@/lib/micro-types";
import { seedForSlug } from "@/lib/micro-seed";
import MicroChartPanel from "@/components/MicroChartPanel";

const STORAGE_KEY = "romex_micro_torta_trozada_lima";
const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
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
    const dil = String(r.dilucion || "").toUpperCase().trim();
    let dilucion: DilucionNivel = "";
    if (dil.startsWith("SEG")) dilucion = "SEGUNDA";
    else if (dil.startsWith("TER")) dilucion = "TERCERA";
    else if (dil) dilucion = dil as DilucionNivel;
    out.push({
      id: String(r.id || makeId()), fechaAnalisis: String(r.fechaAnalisis || ""),
      fechaProduccion: String(r.fechaProduccion || ""), turno: "",
      parrilla: String(r.codigoMuestra || r.parrilla || ""), lote: String(r.lote || ""),
      rtaw: av(r.rtaw), mohos: av(r.mohos), cTotales: av(r.cTotales), eColi: av(r.eColi),
      enterobacterias: av(r.enterobacterias), levaduras: av(r.levaduras), sAureus: av(r.sAureus),
      analista: String(r.analista || ""), liberado: Boolean(r.liberado),
      liberadoPor: String(r.liberadoPor || ""), fechaLiberacion: String(r.fechaLiberacion || ""),
      observaciones: String(r.observaciones || ""), createdAt: String(r.createdAt || new Date().toISOString()),
      codigoMuestra: String(r.codigoMuestra || ""), dilucion,
    });
  }
  return out;
}

export default function TrozadaLimaRegistros() {
  const [rows, setRows] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");
  const [showChart, setShowChart] = useState(false);

  useEffect(() => {
    let data = loadRows();
    if (data.length === 0) {
      const seed = seedForSlug("torta-trozada-lima");
      if (seed?.length) { data = seed; safeSetJSON(STORAGE_KEY, data); }
    }
    setRows(data); setReady(true);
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
    if (t) list = list.filter((r) =>
      (r.lote || "").toLowerCase().includes(t) || (r.codigoMuestra || "").toLowerCase().includes(t) || (r.dilucion || "").toLowerCase().includes(t)
    );
    return [...list].sort((a, b) => (b.fechaAnalisis || "").localeCompare(a.fechaAnalisis || ""));
  }, [rows, month, q]);

  if (!ready) return <div className="p-8">Cargando…</div>;

  return (
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header className="sticky top-0 z-20 h-[64px] flex items-center gap-3 px-4 border-b" style={{ background: "var(--md-surface-container-low)" }}>
        <Link href="/dashboard/microbiologia/registros" className="p-2 rounded-full"><ArrowLeft size={18} /></Link>
        <Beaker size={18} className="text-[var(--md-primary)]" />
        <div className="flex-1 min-w-0"><h1 className="text-[16px] font-medium">Torta trozada Lima</h1><p className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>Lote · código muestra · dilución 2ª/3ª</p></div>
        <button type="button" onClick={() => setShowChart(true)} className="h-9 px-3 rounded-full text-[13px] border inline-flex items-center gap-1.5"><BarChart3 size={16} /> Gráfico</button>
      </header>
      <main className="max-w-[1400px] mx-auto px-3 sm:px-5 py-5">
        <div className="mb-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setMonth("")} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={!month ? { background: "var(--md-secondary-container)", borderColor: "transparent" } : { borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>Todos ({rows.length})</button>
          {months.map(([k, n]) => (
            <button key={k} type="button" onClick={() => setMonth(k)} className="h-9 px-3.5 rounded-full text-[13px] font-medium border" style={month === k ? { background: "var(--md-secondary-container)", borderColor: "transparent" } : { borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>{monthLabel(k)} · {n}</button>
          ))}
        </div>
        <div className="relative mb-4 max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--md-on-surface-variant)" }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar lote, código A(n)…" className="w-full h-10 pl-9 pr-3 rounded-xl border text-[14px]" />
        </div>
        <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--md-surface-container-lowest)" }}>
          <div className="overflow-x-auto"><table className="w-full text-[11.5px] border-collapse">
            <thead><tr style={{ background: "var(--md-surface-container)", color: "var(--md-on-surface-variant)" }}>
              <th className="border px-1.5 py-2 text-left">F. ANÁLISIS</th><th className="border px-1.5 py-2 text-left">LOTE</th><th className="border px-1.5 py-2 text-left">CÓD. MUESTRA</th><th className="border px-1.5 py-2 text-center"># DILUCIÓN</th><th className="border px-1.5 py-2 text-right">RTAW</th><th className="border px-1.5 py-2 text-right">MOHOS</th><th className="border px-1.5 py-2 text-left">LIBERADO</th>
            </tr></thead>
            <tbody>{filtered.map((r) => (
              <tr key={r.id}>
                <td className="border px-1.5 py-1">{fmtDate(r.fechaAnalisis)}</td>
                <td className="border px-1.5 py-1 font-medium">{r.lote || "—"}</td>
                <td className="border px-1.5 py-1 font-semibold">{r.codigoMuestra || "—"}</td>
                <td className="border px-1.5 py-1 text-center"><span className="px-1.5 py-0.5 rounded text-[10px] font-semibold" style={{ background: r.dilucion === "SEGUNDA" ? "var(--md-primary-container)" : "var(--md-secondary-container)" }}>{r.dilucion || "—"}</span></td>
                <td className="border px-1.5 py-1 text-right">{assayToDisplay(r.rtaw)}</td>
                <td className="border px-1.5 py-1 text-right">{assayToDisplay(r.mohos)}</td>
                <td className="border px-1.5 py-1">{r.liberado ? <span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium"><CheckCircle2 size={11} /> LIBERADO</span> : "PEND."}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      </main>
      <MicroChartPanel open={showChart} onClose={() => setShowChart(false)} title="Torta trozada Lima · RTAW / Mohos" rows={rows} modes={["range", "month", "lotes"]} defaultMode="lotes" xKey="lote" defaultType="bar" />
    </div>
  );
}
