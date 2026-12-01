/** Catálogo de módulos Físico Químico — 1 por hoja del Excel RRF */
export type FqSlug =
  | "torta-trozada"
  | "torta-alcalina"
  | "cocoa"
  | "manteca"
  | "licor"
  | "prensa"
  | "validacion-licor"
  | "grasa-nirs"
  | "grasa-pt";

export interface FqModuleDef {
  slug: FqSlug;
  title: string;
  short: string;
  description: string;
  codigo: string;
  storageKey: string;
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
    fields: { parrilla: true, humedad: true, ph: true, grasa: true, ceniza: true, liberado: true },
  },
  {
    slug: "torta-alcalina",
    title: "Torta Alcalina",
    short: "Torta alcalina",
    description: "Análisis físico-químico de torta alcalina",
    codigo: "RRF-01",
    storageKey: "romex_fq_torta_alcalina",
    fields: { parrilla: true, humedad: true, ph: true, grasa: true, ceniza: true, liberado: true },
  },
  {
    slug: "cocoa",
    title: "Cocoa",
    short: "Natural · Alcalina · Orgánica",
    description: "Cocoa natural, alcalina y orgánica",
    codigo: "RRF-01",
    storageKey: "romex_fq_cocoa",
    fields: { parrilla: true, humedad: true, ph: true, grasa: true, ceniza: true, liberado: true },
  },
  {
    slug: "manteca",
    title: "Manteca de Cacao",
    short: "Manteca",
    description: "Humedad, acidez, tanque y liberación de manteca",
    codigo: "RRF-06",
    storageKey: "romex_fq_manteca",
    fields: { humedad: true, acidez: true, tanque: true, origen: true, liberado: true },
  },
  {
    slug: "licor",
    title: "Licor",
    short: "Licor de cacao",
    description: "Acidez, pH, humedad, grasa, ceniza y fineza",
    codigo: "RRF-02",
    storageKey: "romex_fq_licor",
    fields: { humedad: true, ph: true, grasa: true, ceniza: true, acidez: true, fineza: true, tanque: true, liberado: true },
  },
  {
    slug: "prensa",
    title: "Torta Disco (Prensa)",
    short: "Análisis prensa",
    description: "Resultados de laboratorio de torta disco-prensa",
    codigo: "RRF-03",
    storageKey: "romex_fq_prensa",
    fields: { humedad: true, ph: true, grasa: true, ceniza: true, prensa: true, origen: true, liberado: true },
  },
  {
    slug: "validacion-licor",
    title: "Validación Licor Mondelez",
    short: "Validación Mondelez",
    description: "Validación de licor esterilizado (acidez, pH, fineza)",
    codigo: "RRF-VL",
    storageKey: "romex_fq_validacion_licor",
    fields: { humedad: true, ph: true, grasa: true, ceniza: true, acidez: true, fineza: true, tanque: true, liberado: true },
  },
  {
    slug: "grasa-nirs",
    title: "% Grasa Licor NIRS",
    short: "Línea NIRS",
    description: "Control de % grasa de licor para línea NIRS",
    codigo: "RRF-NIRS",
    storageKey: "romex_fq_grasa_nirs",
    fields: { grasa: true, tanque: true, liberado: true },
  },
  {
    slug: "grasa-pt",
    title: "Análisis % Grasa PT",
    short: "% Grasa PT",
    description: "Pesos y % grasa de producto terminado / muestras",
    codigo: "RRF-PT",
    storageKey: "romex_fq_grasa_pt",
    fields: { grasa: true, liberado: true },
  },
];

export function getFqModule(slug: string): FqModuleDef | undefined {
  return FQ_MODULES.find((m) => m.slug === slug);
}

export const FQ_SLUGS = FQ_MODULES.map((m) => m.slug);
