/** Datos de ejemplo inspirados en el Excel de Torta estándar (laboratorio RomEx). */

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

/** Dos lotes con parrillas, como en la captura del Excel. */
export function seedTortaEstandar(): MicroRow[] {
  const base = {
    analista: "ZORKA",
    liberado: true,
    liberadoPor: "NEREYDA",
    fechaLiberacion: "2026-11-02",
    cTotales: lt(),
    eColi: lt(),
    enterobacterias: lt(),
    levaduras: lt(),
    sAureus: lt(),
  };

  const lote1 = "203261014";
  const lote2 = "204261014";

  const a: MicroRow[] = ["N-1", "N-2", "N-3", "N-4", "N-5", "N-6", "N-7"].map((parrilla, i) =>
    row({
      ...base,
      fechaAnalisis: "2026-10-29",
      fechaProduccion: "2026-10-28",
      turno: i < 3 ? "I" : "II",
      parrilla,
      lote: lote1,
      rtaw: num(4700),
      mohos: num(0),
    })
  );

  const b: MicroRow[] = [
    { p: "N-1", rtaw: 800, mohos: 20, t: "II" as const, fa: "2026-10-15", fp: "2026-10-14" },
    { p: "N-2", rtaw: 800, mohos: 20, t: "II" as const, fa: "2026-10-15", fp: "2026-10-14" },
    { p: "N-3", rtaw: 800, mohos: 20, t: "II" as const, fa: "2026-10-15", fp: "2026-10-14" },
    { p: "N-4", rtaw: 800, mohos: 20, t: "II" as const, fa: "2026-10-15", fp: "2026-10-14" },
    { p: "N-5", rtaw: 800, mohos: 20, t: "II" as const, fa: "2026-10-15", fp: "2026-10-14" },
    { p: "N-6", rtaw: 500, mohos: 10, t: "I" as const, fa: "2026-10-16", fp: "2026-10-15" },
    { p: "N-7", rtaw: 500, mohos: 10, t: "I" as const, fa: "2026-10-16", fp: "2026-10-15" },
  ].map((x) =>
    row({
      ...base,
      fechaAnalisis: x.fa,
      fechaProduccion: x.fp,
      turno: x.t,
      parrilla: x.p,
      lote: lote2,
      rtaw: num(x.rtaw),
      mohos: num(x.mohos),
      fechaLiberacion: "2026-10-20",
    })
  );

  // fila N-1 del primer bloque a veces vacía en Excel; incluimos una pendiente de ejemplo
  a.push(
    row({
      fechaAnalisis: "",
      fechaProduccion: "",
      turno: "",
      parrilla: "N-8",
      lote: lote1,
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
    })
  );

  return [...a, ...b];
}

export function seedForSlug(slug: string): MicroRow[] | null {
  if (slug === "torta-estandar") return seedTortaEstandar();
  // mismo patrón de demo para otros lote-parrilla (datos genéricos)
  if (
    slug === "torta-alcalina" ||
    slug === "cocoa" ||
    slug === "cocoa-gourmet" ||
    slug === "torta-trozada-lima"
  ) {
    return seedTortaEstandar().map((r) => ({
      ...r,
      id: makeId(),
      lote: r.lote.startsWith("20") ? `DEMO-${r.lote}` : r.lote,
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
