/** Importación de datos históricos Excel 2026 → safe-storage */
import { safeSetJSON, safeGetJSON } from "@/lib/safe-storage";
import { FQ_MODULES } from "@/lib/fq-modules";

export type ImportResult = {
  key: string;
  title: string;
  ok: boolean;
  count: number;
  error?: string;
};

const KEY_TO_TITLE: Record<string, string> = Object.fromEntries(
  FQ_MODULES.map((m) => [m.storageKey, m.title])
);

/** Carga un módulo desde /data/fq/{storageKey}.json */
export async function importFqStorageKey(
  storageKey: string,
  mode: "replace" | "skip-if-has-data" = "replace"
): Promise<ImportResult> {
  const title = KEY_TO_TITLE[storageKey] || storageKey;
  try {
    if (mode === "skip-if-has-data") {
      const existing = safeGetJSON<unknown[]>(storageKey, []);
      if (Array.isArray(existing) && existing.length > 0) {
        return { key: storageKey, title, ok: true, count: existing.length, error: "ya tenía datos (omitido)" };
      }
    }
    const res = await fetch(`/data/fq/${storageKey}.json`, { cache: "no-store" });
    if (!res.ok) {
      return { key: storageKey, title, ok: false, count: 0, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    if (!Array.isArray(data)) {
      return { key: storageKey, title, ok: false, count: 0, error: "JSON inválido" };
    }
    const saved = safeSetJSON(storageKey, data);
    if (!saved.ok) {
      return {
        key: storageKey,
        title,
        ok: false,
        count: 0,
        error: saved.error || "No se pudo guardar (¿cuota localStorage?)",
      };
    }
    return { key: storageKey, title, ok: true, count: data.length };
  } catch (e) {
    return {
      key: storageKey,
      title,
      ok: false,
      count: 0,
      error: e instanceof Error ? e.message : "Error de red",
    };
  }
}

/** Importa todos los módulos FQ (lab + registro prensas) */
export async function importAllFqData(
  mode: "replace" | "skip-if-has-data" = "replace"
): Promise<ImportResult[]> {
  const keys = FQ_MODULES.map((m) => m.storageKey);
  const results: ImportResult[] = [];
  for (const key of keys) {
    results.push(await importFqStorageKey(key, mode));
  }
  return results;
}

export function fqSeedManifestUrl() {
  return "/data/fq/manifest.json";
}
