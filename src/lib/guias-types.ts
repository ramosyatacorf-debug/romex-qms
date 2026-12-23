/** Tipos y catálogo para Gestión de Guías de Remisión (RomEx QMS) */

export type HojaTipo =
  | "transporte"
  | "proveedores"
  | "recepcion"
  | "calidad"
  | "pesaje"
  | "otra";

export const HOJA_TIPOS: { id: HojaTipo; label: string; short: string; color: string }[] = [
  { id: "transporte", label: "Transporte", short: "Transporte", color: "#1565c0" },
  { id: "proveedores", label: "Proveedores de grano", short: "Proveedores", color: "#2e7d32" },
  { id: "recepcion", label: "Recepción", short: "Recepción", color: "#6a1b9a" },
  { id: "calidad", label: "Calidad de grano", short: "Calidad", color: "#e65100" },
  { id: "pesaje", label: "Pesaje / sacos-kg", short: "Pesaje", color: "#00838f" },
  { id: "otra", label: "Otra / miscelánea", short: "Otra", color: "#546e7a" },
];

export type CalidadEstado = "pendiente" | "aprobado" | "observado" | "rechazado";

export interface CalidadGrano {
  estado: CalidadEstado;
  humedadPct?: number | null;
  defectosPct?: number | null;
  granoSanoPct?: number | null;
  observaciones?: string;
  validadoPor?: string;
  validadoEn?: string;
}

export interface PageLabel {
  from: number;
  to: number;
  tipo: HojaTipo;
}

export interface Guia {
  id: string;
  numeroGuia: string;
  zona: string;
  sacos: number;
  kilos: number;
  fechaRecepcion: string;
  anio: number;
  mes: number;
  fileName: string;
  fileData: string;
  createdAt: string;
  totalPaginas?: number;
  pageLabels?: PageLabel[];
  calidad?: CalidadGrano;
  lotesVinculados?: string[];
}

export interface CompiladoFuente {
  guiaId: string;
  numeroGuia: string;
  zona: string;
  paginas: number[];
  tipos: HojaTipo[];
}

export interface Compilado {
  id: string;
  nombre: string;
  descripcion: string;
  fuentes: CompiladoFuente[];
  tipoHojaPrincipal: HojaTipo | "mixto";
  loteVinculado?: string;
  fileData?: string;
  fileName: string;
  sacosTotal: number;
  kilosTotal: number;
  createdAt: string;
}

export const STORAGE_GUIAS = "romex_guias_remision";
export const STORAGE_COMPILADOS = "romex_guias_compilados";

export function autoEtiquetarPaginas(totalPaginas: number): PageLabel[] {
  const n = Math.max(1, Math.floor(totalPaginas) || 1);
  if (n === 1) return [{ from: 1, to: 1, tipo: "otra" }];
  if (n === 2) {
    return [
      { from: 1, to: 1, tipo: "transporte" },
      { from: 2, to: 2, tipo: "proveedores" },
    ];
  }
  if (n === 3) {
    return [
      { from: 1, to: 1, tipo: "transporte" },
      { from: 2, to: 2, tipo: "proveedores" },
      { from: 3, to: 3, tipo: "calidad" },
    ];
  }
  if (n <= 5) {
    return [
      { from: 1, to: 1, tipo: "transporte" },
      { from: 2, to: Math.min(3, n), tipo: "proveedores" },
      { from: Math.min(4, n), to: Math.min(4, n), tipo: "recepcion" },
      ...(n >= 5 ? [{ from: 5, to: n, tipo: "calidad" as HojaTipo }] : []),
    ];
  }
  const mid = Math.ceil(n / 2);
  return [
    { from: 1, to: 1, tipo: "transporte" },
    { from: 2, to: Math.min(mid, n - 2), tipo: "proveedores" },
    { from: Math.min(mid + 1, n - 1), to: Math.min(mid + 1, n - 1), tipo: "recepcion" },
    { from: Math.min(mid + 2, n), to: Math.max(Math.min(mid + 2, n), n - 1), tipo: "pesaje" },
    { from: n, to: n, tipo: "calidad" },
  ].filter((l) => l.from <= l.to && l.from >= 1);
}

export function paginasDeTipo(g: Guia, tipo: HojaTipo): number[] {
  const labels = g.pageLabels || [];
  const pages: number[] = [];
  for (const L of labels) {
    if (L.tipo !== tipo) continue;
    for (let p = L.from; p <= L.to; p++) pages.push(p);
  }
  return [...new Set(pages)].sort((a, b) => a - b);
}

export function validarCalidad(c?: CalidadGrano): { ok: boolean; avisos: string[] } {
  const avisos: string[] = [];
  if (!c || c.estado === "pendiente") {
    avisos.push("Calidad de grano pendiente de validar.");
    return { ok: false, avisos };
  }
  if (c.humedadPct != null && c.humedadPct > 8) {
    avisos.push(`Humedad elevada (${c.humedadPct}%). Revisar especificación.`);
  }
  if (c.defectosPct != null && c.defectosPct > 5) {
    avisos.push(`Defectos elevados (${c.defectosPct}%).`);
  }
  if (c.estado === "rechazado") {
    avisos.push("Guía con calidad RECHAZADA.");
    return { ok: false, avisos };
  }
  if (c.estado === "observado") {
    avisos.push("Guía con calidad OBSERVADA: " + (c.observaciones || "sin detalle"));
  }
  return { ok: c.estado === "aprobado", avisos };
}

export function labelHoja(tipo: HojaTipo): string {
  return HOJA_TIPOS.find((h) => h.id === tipo)?.label || tipo;
}
