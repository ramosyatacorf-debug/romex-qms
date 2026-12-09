/** Helpers de dominio y storage — Estudio de vida útil */

import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import { MONTHS, STORAGE_KEY } from "./constants";
import type { MonthName, ProductDef, RecordRow, Store } from "./types";

export function loadStore(): Store {
  return safeGetJSON<Store>(STORAGE_KEY, { entries: {}, customBaselines: {} });
}

export function persistStore(store: Store): { ok: boolean; error?: string } {
  return safeSetJSON(STORAGE_KEY, store);
}

export function formatVal(record: RecordRow | null | undefined, key: string): string {
  if (!record) return "—";
  if (record.ltFlags?.[key]) return record.ltFlags[key];
  const v = (record as unknown as Record<string, unknown>)[key];
  return v !== null && v !== undefined ? String(v) : "—";
}

export function getProductLots(product: ProductDef, store: Store): string[] {
  const custom = store.customBaselines[product.id]
    ? Object.keys(store.customBaselines[product.id])
    : [];
  return [product.baseLot, ...custom];
}

export function getActiveBaseline(
  product: ProductDef,
  lotCode: string,
  store: Store
): RecordRow {
  if (lotCode === product.baseLot) return product.baseline;
  return store.customBaselines[product.id]?.[lotCode] ?? product.baseline;
}

/** Genera un registro coherente de referencia cuando no hay dato real guardado */
export function buildCoherentMonthRecord(
  product: ProductDef,
  baseline: RecordRow,
  year: number,
  month: string,
  lotCode: string
): RecordRow {
  const startTotal =
    (baseline.year || product.startYear) * 12 +
    MONTHS.indexOf((baseline.month || product.startMonth) as MonthName);
  const curTotal = year * 12 + MONTHS.indexOf(month as MonthName);
  const step = Math.max(0, curTotal - startTotal);
  const seed = (product.id + lotCode).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const wave = Math.sin(seed + curTotal * 1.45) * 0.5;

  const rtamv =
    baseline.rtamv !== null && baseline.rtamv !== undefined
      ? Math.max(0, Math.round((baseline.rtamv + step * 25 + wave * 40) / 10) * 10)
      : null;
  const mohos =
    baseline.mohos !== null && baseline.mohos !== undefined
      ? Math.max(0, Math.round((baseline.mohos + (step > 0 && step % 3 === 0 ? 10 : 0)) / 10) * 10)
      : null;

  return {
    year,
    month,
    lot: baseline.lot,
    source: "Referencia (Editable)",
    rtamv,
    mohos,
    coliformes: baseline.coliformes,
    ecoli: baseline.ecoli,
    enterobact: baseline.enterobact,
    levaduras: baseline.levaduras,
    saureus: baseline.saureus,
    ltFlags: baseline.ltFlags ? { ...baseline.ltFlags } : undefined,
    humedad:
      baseline.humedad !== undefined && baseline.humedad !== null
        ? +(Math.max(0.01, baseline.humedad + step * 0.03 + wave * 0.02)).toFixed(2)
        : null,
    ph: baseline.ph !== undefined ? +(baseline.ph - step * 0.01 + wave * 0.02).toFixed(2) : undefined,
    acidez:
      baseline.acidez !== undefined
        ? +(Math.max(0.1, baseline.acidez + step * 0.02 + wave * 0.01)).toFixed(2)
        : undefined,
    grasa: baseline.grasa !== undefined ? +(baseline.grasa + wave * 0.08).toFixed(2) : undefined,
    ceniza: baseline.ceniza !== undefined ? +(baseline.ceniza + wave * 0.05).toFixed(2) : undefined,
    fineza:
      baseline.fineza !== undefined
        ? +(Math.min(99.95, baseline.fineza + wave * 0.06)).toFixed(2)
        : undefined,
  };
}

export function getComparisonRecord(
  product: ProductDef,
  baseline: RecordRow,
  year: number,
  month: string,
  lotCode: string,
  store: Store
): RecordRow {
  const list = store.entries[product.id] || [];
  const found = list.filter(
    (r) => r.lot === lotCode && r.year === year && r.month === month
  );
  if (found.length > 0) return found[found.length - 1];
  return buildCoherentMonthRecord(product, baseline, year, month, lotCode);
}

export function countEntries(store: Store): number {
  let n = 0;
  for (const arr of Object.values(store.entries)) {
    if (Array.isArray(arr)) n += arr.length;
  }
  return n;
}
