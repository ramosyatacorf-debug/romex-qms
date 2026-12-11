/** Datos de ejemplo tomados del Excel real (Torta estándar 2026). Multi-día por parrilla. */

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

/**
 * Ejemplos reales del Excel:
 * - 3260109: N-1..N-3 el 10/01 (turno II), N-4..N-8 el 12/01 (turno I) → multi-día
 * - 7260112: N-1..N-2 un día, N-3..N-5 otro, N-6..N-8 otro
 * - 23251229: N-1 y N-8 vacías (incompleto)
 */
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

  const loteC = "23251229";
  const c: MicroRow[] = [
    row({
      fechaAnalisis: "",
      fechaProduccion: "",
      turno: "",
      parrilla: "N-1",
      lote: loteC,
      rtaw: empty(),
      mohos: empty(),
      cTotales: empty(),
      eColi: empty(),
      enterobacterias: empty(),
      levaduras: empty(),
      sAureus: empty(),
      analista: "",
      liberado: false,
      liberadoPor: "",
      fechaLiberacion: "",
    }),
    ...["N-2", "N-3", "N-4", "N-5", "N-6", "N-7"].map((p) =>
      row({
        ...liberado,
        fechaAnalisis: "2026-01-02",
        fechaProduccion: "2025-12-30",
        turno: "II",
        parrilla: p,
        lote: loteC,
        rtaw: num(0),
        mohos: num(0),
        fechaLiberacion: "2026-01-07",
      })
    ),
    row({
      fechaAnalisis: "",
      fechaProduccion: "",
      turno: "",
      parrilla: "N-8",
      lote: loteC,
      rtaw: empty(),
      mohos: empty(),
      cTotales: empty(),
      eColi: empty(),
      enterobacterias: empty(),
      levaduras: empty(),
      sAureus: empty(),
      analista: "",
      liberado: false,
      liberadoPor: "",
      fechaLiberacion: "",
    }),
  ];

  return [...a, ...b, ...c];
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
  if (slug === "prensa") {
    return seedTortaEstandar().map((r, i) => ({
      ...r,
      id: makeId(),
      lote: `PRENSA-${r.lote}`,
      parrilla: `BB-${(i % 4) + 1}`,
    }));
  }
  return null;
}
