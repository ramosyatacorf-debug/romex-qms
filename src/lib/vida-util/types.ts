/** Tipos del módulo Estudio de vida útil */

export type MonthName =
  | "Enero" | "Febrero" | "Marzo" | "Abril" | "Mayo" | "Junio"
  | "Julio" | "Agosto" | "Septiembre" | "Octubre" | "Noviembre" | "Diciembre";

export type AreaMode = "micro" | "fisico";

export interface RecordRow {
  year: number;
  month: MonthName | string;
  lot: string;
  source: string;
  rtamv?: number | null;
  mohos?: number | null;
  coliformes?: number | null;
  ecoli?: number | null;
  enterobact?: number | null;
  levaduras?: number | null;
  saureus?: number | null;
  humedad?: number | null;
  ph?: number;
  acidez?: number;
  grasa?: number;
  ceniza?: number;
  fineza?: number;
  ltFlags?: Record<string, string>;
}

export interface ProductDef {
  id: string;
  name: string;
  baseLot: string;
  startYear: number;
  startMonth: MonthName;
  fq: Record<string, number>;
  baseline: RecordRow;
}

export interface Store {
  entries: Record<string, RecordRow[]>;
  customBaselines: Record<string, Record<string, RecordRow>>;
}

export interface ParamDef {
  key: string;
  label: string;
}
