/** Datos de ejemplo tomados del Excel real. */

import type { MicroRow } from "@/lib/micro-types";
import { makeId } from "@/lib/micro-types";

function lt(n = 10) {
  return { kind: "lt" as const, value: n };
}
function num(v: number) {
  return { kind: "number" as const, value: v };
}
function empty() {
  return { kind: "empty" as const };
}

function row(
  partial: Omit<MicroRow, "id" | "createdAt" | "observaciones"> & { observaciones?: string }
): MicroRow {
  return {
    ...partial,
    id: makeId(),
    observaciones: partial.observaciones || "",
    createdAt: new Date().toISOString(),
  };
}

const pathogens = {
  cTotales: lt(),
  eColi: lt(),
  enterobacterias: lt(),
  levaduras: lt(),
  sAureus: lt(),
};

export function seedTortaEstandar(): MicroRow[] {
  const liberado = {
    analista: "ZORKA",
    liberado: true,
    liberadoPor: "NEREYDA",
    ...pathogens,
  };

  const loteA = "3260109";
  const a: MicroRow[] = [
    row({ ...liberado, fechaAnalisis: "2026-01-10", fechaProduccion: "2026-01-09", turno: "II", parrilla: "N-1", lote: loteA, rtaw: num(300), mohos: num(0), fechaLiberacion: "2026-01-15" }),
    row({ ...liberado, fechaAnalisis: "2026-01-10", fechaProduccion: "2026-01-09", turno: "II", parrilla: "N-2", lote: loteA, rtaw: num(300), mohos: num(0), fechaLiberacion: "2026-01-15" }),
    row({ ...liberado, fechaAnalisis: "2026-01-10", fechaProduccion: "2026-01-09", turno: "II", parrilla: "N-3", lote: loteA, rtaw: num(300), mohos: num(0), fechaLiberacion: "2026-01-15" }),
    row({ ...liberado, fechaAnalisis: "2026-01-12", fechaProduccion: "2026-01-10", turno: "I", parrilla: "N-4", lote: loteA, rtaw: num(1900), mohos: num(10), fechaLiberacion: "2026-01-17" }),
    row({ ...liberado, fechaAnalisis: "2026-01-12", fechaProduccion: "2026-01-10", turno: "I", parrilla: "N-5", lote: loteA, rtaw: num(1900), mohos: num(10), fechaLiberacion: "2026-01-17" }),
    row({ ...liberado, fechaAnalisis: "2026-01-12", fechaProduccion: "2026-01-10", turno: "I", parrilla: "N-6", lote: loteA, rtaw: num(1900), mohos: num(10), fechaLiberacion: "2026-01-17" }),
    row({ ...liberado, fechaAnalisis: "2026-01-12", fechaProduccion: "2026-01-10", turno: "I", parrilla: "N-7", lote: loteA, rtaw: num(1900), mohos: num(10), fechaLiberacion: "2026-01-17" }),
    row({ ...liberado, fechaAnalisis: "2026-01-12", fechaProduccion: "2026-01-10", turno: "I", parrilla: "N-8", lote: loteA, rtaw: num(1900), mohos: num(10), fechaLiberacion: "2026-01-17" }),
  ];

  const loteB = "7260112";
  const b: MicroRow[] = [
    row({ ...liberado, fechaAnalisis: "2026-01-13", fechaProduccion: "2026-01-12", turno: "II", parrilla: "N-1", lote: loteB, rtaw: num(200), mohos: num(10), fechaLiberacion: "2026-01-18" }),
    row({ ...liberado, fechaAnalisis: "2026-01-13", fechaProduccion: "2026-01-12", turno: "II", parrilla: "N-2", lote: loteB, rtaw: num(200), mohos: num(10), fechaLiberacion: "2026-01-18" }),
    row({ ...liberado, fechaAnalisis: "2026-01-16", fechaProduccion: "2026-01-15", turno: "II", parrilla: "N-3", lote: loteB, rtaw: num(4300), mohos: num(0), fechaLiberacion: "2026-01-21" }),
    row({ ...liberado, fechaAnalisis: "2026-01-16", fechaProduccion: "2026-01-15", turno: "II", parrilla: "N-4", lote: loteB, rtaw: num(4300), mohos: num(0), fechaLiberacion: "2026-01-21" }),
    row({ ...liberado, fechaAnalisis: "2026-01-16", fechaProduccion: "2026-01-15", turno: "II", parrilla: "N-5", lote: loteB, rtaw: num(4300), mohos: num(0), fechaLiberacion: "2026-01-21" }),
    row({ ...liberado, fechaAnalisis: "2026-01-19", fechaProduccion: "2026-01-17", turno: "II", parrilla: "N-6", lote: loteB, rtaw: num(100), mohos: num(0), fechaLiberacion: "2026-01-24" }),
    row({ ...liberado, fechaAnalisis: "2026-01-19", fechaProduccion: "2026-01-17", turno: "II", parrilla: "N-7", lote: loteB, rtaw: num(100), mohos: num(0), fechaLiberacion: "2026-01-24" }),
    row({ ...liberado, fechaAnalisis: "2026-01-19", fechaProduccion: "2026-01-17", turno: "II", parrilla: "N-8", lote: loteB, rtaw: num(100), mohos: num(0), fechaLiberacion: "2026-01-24" }),
  ];

  return [...a, ...b];
}

/** Filas reales de PRENSA 2026 (enero) */
export function seedPrensa(): MicroRow[] {
  const base = { analista: "ZORKA", liberado: true, liberadoPor: "NEREYDA", ...pathogens, tipoPrensa: "standar" as const };
  const samples: Array<Partial<MicroRow> & { rtawN: number; mohosN: number }> = [
    { fechaAnalisis: "2026-01-02", fechaProduccion: "2025-12-30", turno: "I", codigoBigBag: "32,4,11", numBigBag: "2276", numPrensa: "1", tiempo: "20+2", presion: "500", bar: "100", origen: "TOCACHE+MOYOBAMBA", rtawN: 0, mohosN: 0, fechaLiberacion: "2026-01-07" },
    { fechaAnalisis: "2026-01-02", fechaProduccion: "2025-12-30", turno: "I", codigoBigBag: "32,4,11", numBigBag: "2276", numPrensa: "2", tiempo: "20+2", presion: "500", bar: "100", origen: "TOCACHE+MOYOBAMBA", rtawN: 0, mohosN: 0, fechaLiberacion: "2026-01-07" },
    { fechaAnalisis: "2026-01-02", fechaProduccion: "2025-12-30", turno: "I", codigoBigBag: "32,4,11", numBigBag: "2277", numPrensa: "3", tiempo: "20+2", presion: "500", bar: "100", origen: "TOCACHE+MOYOBAMBA", rtawN: 0, mohosN: 0, fechaLiberacion: "2026-01-07" },
    { fechaAnalisis: "2026-01-02", fechaProduccion: "2025-12-30", turno: "I", codigoBigBag: "32,1,12", numBigBag: "2278", numPrensa: "1", tiempo: "20+2", presion: "500", bar: "100", origen: "TOCACHE+MOYOBAMBA", rtawN: 400, mohosN: 0, fechaLiberacion: "2026-01-07" },
    { fechaAnalisis: "2026-01-02", fechaProduccion: "2025-12-30", turno: "I", codigoBigBag: "32,1,12", numBigBag: "2278", numPrensa: "2", tiempo: "20+2", presion: "500", bar: "100", origen: "TOCACHE+MOYOBAMBA", rtawN: 400, mohosN: 0, fechaLiberacion: "2026-01-07" },
    { fechaAnalisis: "2026-01-02", fechaProduccion: "2025-12-30", turno: "II", codigoBigBag: "32,2,13", numBigBag: "2280", numPrensa: "1", tiempo: "20+2", presion: "500", bar: "100", origen: "TOCACHE+MOYOBAMBA", rtawN: 100, mohosN: 0, fechaLiberacion: "2026-01-07" },
    { fechaAnalisis: "2026-01-05", fechaProduccion: "2026-01-03", turno: "II", codigoBigBag: "32,2,21", numBigBag: "2297", numPrensa: "1", tiempo: "20+2", presion: "500", bar: "100", origen: "MOYOBAMBA +TINGO MARIA", rtawN: 900, mohosN: 0, fechaLiberacion: "2026-01-10", tipoPrensa: "organico" },
    { fechaAnalisis: "2026-01-05", fechaProduccion: "2026-01-03", turno: "II", codigoBigBag: "32,2,21", numBigBag: "2297", numPrensa: "2", tiempo: "20+2", presion: "500", bar: "100", origen: "MOYOBAMBA +TINGO MARIA", rtawN: 900, mohosN: 0, fechaLiberacion: "2026-01-10", tipoPrensa: "organico" },
    { fechaAnalisis: "2026-01-05", fechaProduccion: "2026-01-04", turno: "III", codigoBigBag: "32,4,23", numBigBag: "2300", numPrensa: "1", tiempo: "20+2", presion: "500", bar: "100", origen: "TINGO MARIA +TARAPOTO", rtawN: 800, mohosN: 0, fechaLiberacion: "2026-01-10", tipoPrensa: "alcalino" },
    { fechaAnalisis: "2026-01-05", fechaProduccion: "2026-01-04", turno: "III", codigoBigBag: "32,4,23", numBigBag: "2301", numPrensa: "3", tiempo: "20+2", presion: "500", bar: "100", origen: "TINGO MARIA +TARAPOTO", rtawN: 800, mohosN: 0, fechaLiberacion: "2026-01-10", tipoPrensa: "alcalino" },
  ];
  return samples.map((s) =>
    row({
      ...base,
      ...s,
      turno: (s.turno as MicroRow["turno"]) || "I",
      tipoPrensa: (s.tipoPrensa as MicroRow["tipoPrensa"]) || "standar",
      parrilla: String(s.numBigBag || ""),
      lote: String(s.codigoBigBag || ""),
      rtaw: num(s.rtawN),
      mohos: num(s.mohosN),
      fechaLiberacion: s.fechaLiberacion || "",
    })
  );
}

export function seedForSlug(slug: string): MicroRow[] | null {
  if (slug === "torta-estandar") return seedTortaEstandar();
  if (
    slug === "torta-alcalina" ||
    slug === "cocoa" ||
    slug === "cocoa-gourmet" ||
    slug === "torta-trozada-lima"
  ) {
    return seedTortaEstandar().map((r) => ({
      ...r,
      id: makeId(),
      lote: r.lote.startsWith("DEMO") ? r.lote : `DEMO-${r.lote}`,
    }));
  }
  if (slug === "prensa") return seedPrensa();
  return null;
}
