/** Tipos compartidos — registros microbiológicos */

export type AssayKind = "number" | "lt" | "npc" | "empty";

export interface AssayValue {
  kind: AssayKind;
  value?: number;
}

export type Turno = "I" | "II" | "I-II" | "III" | "";

export type PrensaTipo = "standar" | "organico" | "alcalino" | "";

export type DilucionNivel = "SEGUNDA" | "TERCERA" | "PRIMERA" | "CUARTA" | "QUINTA" | "SEXTA" | "";

export interface MicroRow {
  id: string;
  fechaAnalisis: string;
  fechaProduccion: string;
  turno: Turno;
  parrilla: string;
  lote: string;
  rtaw: AssayValue;
  mohos: AssayValue;
  cTotales: AssayValue;
  eColi: AssayValue;
  enterobacterias: AssayValue;
  levaduras: AssayValue;
  sAureus: AssayValue;
  analista: string;
  liberado: boolean;
  liberadoPor: string;
  fechaLiberacion: string;
  observaciones: string;
  createdAt: string;
  codigoBigBag?: string;
  numBigBag?: string;
  numPrensa?: string;
  tiempo?: string;
  presion?: string;
  bar?: string;
  origen?: string;
  tipoPrensa?: PrensaTipo;
  codigoMuestra?: string;
  dilucion?: DilucionNivel;
  codigoTanque?: string;
  hora?: string;
  numTanque?: string;
  tempTanque?: number | null;
  tempTermometro?: number | null;
  diferencia?: number | null;
  origenGrano?: string;
  responsable?: string;
  muestraEnviada?: string;
  pesoMuestra?: string;
  esterilizado?: string;
  destino?: string;
  numDiluciones?: string;
  numCajas?: string;
  colaborador?: string;
}

export function emptyAssay(): AssayValue {
  return { kind: "empty" };
}

export function assayFromInput(raw: string): AssayValue {
  const t = raw.trim().toLowerCase();
  if (!t) return { kind: "empty" };
  if (t === "npc") return { kind: "npc" };
  if (t.startsWith("<") || t === "<10" || t === "＜10") {
    const n = Number(t.replace(/[^0-9.]/g, "")) || 10;
    return { kind: "lt", value: n };
  }
  const n = Number(t.replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return { kind: "empty" };
  return { kind: "number", value: n };
}

export function assayToDisplay(a: AssayValue | undefined): string {
  if (!a || a.kind === "empty") return "—";
  if (a.kind === "lt") return `<${a.value ?? 10}`;
  if (a.kind === "npc") return "NPC";
  if (a.value == null) return "—";
  return String(a.value);
}

export function assayToChart(a: AssayValue | undefined): number | null {
  if (!a || a.kind === "empty" || a.kind === "npc") return null;
  if (a.kind === "lt") return 0;
  return a.value ?? null;
}

export function makeId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* ignore */
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
