/** Utilidades compartidas para módulos de Físico Químico y Registro de Prensas. */

export function str(v: unknown): string {
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

export function safeLower(v: unknown): string {
  return str(v).toLowerCase();
}

export function makeFqId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* ignore */
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function nOrNull(v: unknown): number | null {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function num(v: string): number | null {
  if (!v) return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function sanitizePercent(v: number | null, maxAbs = 100): number | null {
  if (v == null || !Number.isFinite(v) || v < 0 || v > maxAbs) return null;
  return v;
}

export function calcGrasa(muestra: number | null, ini: number | null, fin: number | null): number | null {
  if (muestra == null || ini == null || fin == null || muestra <= 0) return null;
  const g = ((fin - ini) * 100) / muestra;
  return Number.isFinite(g) ? sanitizePercent(Math.round(g * 10000) / 10000) : null;
}

export function calcCeniza(ini: number | null, fin: number | null): number | null {
  if (ini == null || fin == null) return null;
  const c = (fin - ini) * 100;
  return Number.isFinite(c) ? sanitizePercent(Math.round(c * 10000) / 10000) : null;
}

export function fmt(n: number | null | undefined, dec = 2): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toFixed(dec);
}

export function fmtDate(iso: string): string {
  if (!iso || iso.length < 10) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}
