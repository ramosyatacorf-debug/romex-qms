/** Catálogo de módulos Físico Químico — hojas del Excel RRF + Registro de Prensas */
export type FqSlug =
  | "torta-trozada"
  | "torta-alcalina"
  | "cocoa"
  | "manteca"
  | "licor"
  | "prensa"
  | "validacion-licor"
  | "grasa-nirs"
  | "grasa-pt"
  | "nibs-cascara"
  | "registro-prensas";

export interface FqModuleDef {
  slug: FqSlug;
  title: string;
  short: string;
  description: string;
  codigo: string;
  storageKey: string;
  /** lab = formulario genérico [modulo]; special = página dedicada */
  kind: "lab" | "special";
  fields: {
    parrilla?: boolean;
    humedad?: boolean;
    ph?: boolean;
    grasa?: boolean;
    ceniza?: boolean;
    acidez?: boolean;
    fineza?: boolean;
    tanque?: boolean;
    origen?: boolean;
    prensa?: boolean;
    liberado?: boolean;
  };
}

export const FQ_MODULES: FqModuleDef[] = [
  {
    slug: "torta-trozada",
    title: "Torta Trozada",
    short: "Natural / Rainforest",
    description: "Humedad, pH, % grasa y % ceniza por lote y parrilla",
    codigo: "RRF-01",
    storageKey: "romex_fq_torta_trozada",
    kind: "lab",
    fields: { parrilla: true, humedad: true, ph: true, grasa: true, ceniza: true, liberado: true },
  },
  {
    slug: "torta-alcalina",
    title: "Torta Alcalina",
    short: "Torta alcalina",
    description: "Análisis físico-químico de torta alcalina",
    codigo: "RRF-01",
    storageKey: "romex_fq_torta_alcalina",
    kind: "lab",
    fields: { parrilla: true, humedad: true, ph: true, grasa: true, ceniza: true, liberado: true },
  },
  {
    slug: "cocoa",
    title: "Cocoa",
    short: "Natural · Alcalina · Orgánica",
    description: "Cocoa natural, alcalina y orgánica",
    codigo: "RRF-01",
    storageKey: "romex_fq_cocoa",
    kind: "lab",
    fields: { parrilla: true, humedad: true, ph: true, grasa: true, ceniza: true, liberado: true },
  },
  {
    slug: "nibs-cascara",
    title: "Análisis de Nibs y Cáscara",
    short: "Descascarilladora · ventanas",
    description: "Control de cáscara e impurezas en nibs y nibs en cáscara por ventana",
    codigo: "FQ-21",
    storageKey: "romex_fq_nibs_cascara",
    kind: "special",
    fields: {},
  },
  {
    slug: "manteca",
    title: "Manteca de Cacao",
    short: "Manteca",
    description: "Humedad, acidez, tanque y liberación de manteca",
    codigo: "RRF-06",
    storageKey: "romex_fq_manteca",
    kind: "lab",
    fields: { humedad: true, acidez: true, tanque: true, origen: true, liberado: true },
  },
  {
    slug: "licor",
    title: "Licor",
    short: "Licor de cacao",
    description: "Acidez, pH, humedad, grasa, ceniza y fineza",
    codigo: "RRF-02",
    storageKey: "romex_fq_licor",
    kind: "lab",
    fields: { humedad: true, ph: true, grasa: true, ceniza: true, acidez: true, fineza: true, tanque: true, liberado: true },
  },
  {
    slug: "prensa",
    title: "Torta Disco (Análisis)",
    short: "Lab. prensa",
    description: "Resultados de laboratorio de torta disco (hoja PRENSA del Excel)",
    codigo: "RRF-03",
    storageKey: "romex_fq_prensa",
    kind: "lab",
    fields: { humedad: true, ph: true, grasa: true, ceniza: true, prensa: true, origen: true, liberado: true },
  },
  {
    slug: "registro-prensas",
    title: "Registro de Prensas",
    short: "Producción · BigBag",
    description: "Control productivo Torta Disco: BigBag, prensa 1–3, % grasa, dashboard",
    codigo: "RRF-PRENSA",
    storageKey: "romex_registro_prensas",
    kind: "special",
    fields: { humedad: true, ph: true, grasa: true, ceniza: true, prensa: true, origen: true, liberado: true },
  },
  {
    slug: "validacion-licor",
    title: "Validación Licor Mondelez",
    short: "Validación Mondelez",
    description: "Validación de licor esterilizado (acidez, pH, fineza)",
    codigo: "RRF-VL",
    storageKey: "romex_fq_validacion_licor",
    kind: "lab",
    fields: { humedad: true, ph: true, grasa: true, ceniza: true, acidez: true, fineza: true, tanque: true, liberado: true },
  },
  {
    slug: "grasa-nirs",
    title: "% Grasa Licor NIRS",
    short: "Línea NIRS",
    description: "Control de % grasa de licor para línea NIRS",
    codigo: "RRF-NIRS",
    storageKey: "romex_fq_grasa_nirs",
    kind: "lab",
    fields: { grasa: true, tanque: true, liberado: true },
  },
  {
    slug: "grasa-pt",
    title: "Análisis % Grasa PT",
    short: "% Grasa PT",
    description: "Pesos y % grasa de producto terminado / muestras",
    codigo: "RRF-PT",
    storageKey: "romex_fq_grasa_pt",
    kind: "lab",
    fields: { grasa: true, liberado: true },
  },
];

export function getFqModule(slug: string): FqModuleDef | undefined {
  return FQ_MODULES.find((m) => m.slug === slug);
}

export const FQ_SLUGS = FQ_MODULES.map((m) => m.slug);
