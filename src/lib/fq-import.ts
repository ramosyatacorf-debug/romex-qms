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

async function fetchSeedArray(storageKey: string): Promise<unknown[]> {
  const gzUrl = `/data/fq/${storageKey}.json.gz`;
  const plainUrl = `/data/fq/${storageKey}.json`;

  const tryGz = async () => {
    const res = await fetch(gzUrl, { cache: "no-store" });
    if (!res.ok) throw new Error(`gz ${res.status}`);
    if (typeof DecompressionStream === "undefined") {
      throw new Error("no DecompressionStream");
    }
    const stream = res.body!.pipeThrough(new DecompressionStream("gzip"));
    const text = await new Response(stream).text();
    return JSON.parse(text) as unknown[];
  };

  const tryPlain = async () => {
    const res = await fetch(plainUrl, { cache: "no-store" });
    if (!res.ok) throw new Error(`json ${res.status}`);
    return (await res.json()) as unknown[];
  };

  try {
    return await tryGz();
  } catch {
    return await tryPlain();
  }
}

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
    const data = await fetchSeedArray(storageKey);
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
