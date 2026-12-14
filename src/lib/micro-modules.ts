/** Catálogo de registros microbiológicos (hojas del Excel de laboratorio) */

export type MicroKind = "lote-parrilla" | "prensa" | "dilucion" | "muestreo" | "temperatura";

export type MicroSlug =
  | "torta-estandar"
  | "torta-alcalina"
  | "cocoa"
  | "cocoa-gourmet"
  | "torta-trozada-lima"
  | "prensa"
  | "licor"
  | "plaguicidas"
  | "recuperaciones"
  | "control-temperatura";

export interface MicroModuleDef {
  slug: MicroSlug;
  title: string;
  short: string;
  description: string;
  kind: MicroKind;
  storageKey: string;
  ready: boolean;
  chartSeries: Array<"rtaw" | "mohos">;
  parrillasDefault: string[];
}

export const MICRO_MODULES: MicroModuleDef[] = [
  {
    slug: "torta-estandar",
    title: "Torta estándar",
    short: "Lotes · Parrillas N-1…N-8",
    description: "Resultados microbiológicos por lote y parrilla (RTAW, mohos, patógenos).",
    kind: "lote-parrilla",
    storageKey: "romex_micro_torta_estandar",
    ready: true,
    chartSeries: ["rtaw", "mohos"],
    parrillasDefault: ["N-1", "N-2", "N-3", "N-4", "N-5", "N-6", "N-7", "N-8"],
  },
  {
    slug: "torta-alcalina",
    title: "Torta alcalina",
    short: "Lotes · Parrillas",
    description: "Análisis microbiológico de torta alcalina por lote.",
    kind: "lote-parrilla",
    storageKey: "romex_micro_torta_alcalina",
    ready: true,
    chartSeries: ["rtaw", "mohos"],
    parrillasDefault: ["N-1", "N-2", "N-3", "N-4", "N-5", "N-6", "N-7", "N-8"],
  },
  {
    slug: "cocoa",
    title: "Cocoa",
    short: "Lotes · Parrillas",
    description: "Resultados micro de cocoa por lote y parrilla.",
    kind: "lote-parrilla",
    storageKey: "romex_micro_cocoa",
    ready: true,
    chartSeries: ["rtaw", "mohos"],
    parrillasDefault: ["N-1", "N-2", "N-3", "N-4", "N-5", "N-6", "N-7", "N-8"],
  },
  {
    slug: "cocoa-gourmet",
    title: "Cocoa gourmet",
    short: "Lotes · Parrillas",
    description: "Control microbiológico de cocoa gourmet.",
    kind: "lote-parrilla",
    storageKey: "romex_micro_cocoa_gourmet",
    ready: true,
    chartSeries: ["rtaw", "mohos"],
    parrillasDefault: ["N-1", "N-2", "N-3", "N-4", "N-5", "N-6", "N-7", "N-8"],
  },
  {
    slug: "torta-trozada-lima",
    title: "Torta trozada Lima",
    short: "Lote · código muestra · dilución 2ª/3ª",
    description: "Torta trozada Lima: lote, código de muestra A(n) y diluciones SEGUNDA/TERCERA.",
    kind: "dilucion",
    storageKey: "romex_micro_torta_trozada_lima",
    ready: true,
    chartSeries: ["rtaw", "mohos"],
    parrillasDefault: [],
  },
  {
    slug: "prensa",
    title: "Prensa",
    short: "Big bag · # prensa · por mes",
    description: "Prensa: código y # big bag, # prensa, tiempo, presión, origen y UFC. Organizado por mes.",
    kind: "prensa",
    storageKey: "romex_micro_prensa",
    ready: true,
    chartSeries: ["rtaw", "mohos"],
    parrillasDefault: [],
  },
  {
    slug: "licor",
    title: "Licor",
    short: "Tanque · lote · esterilizado · por mes",
    description: "Licor: fechas, tanque, lote, esterilizado, destino, UFC y colaborador. Gráfico por rango/mes.",
    kind: "dilucion",
    storageKey: "romex_micro_licor",
    ready: true,
    chartSeries: ["rtaw", "mohos"],
    parrillasDefault: [],
  },
  {
    slug: "plaguicidas",
    title: "Plaguicidas en torta",
    short: "Muestreo · lote · sacos · origen",
    description: "Registro de muestreo de plaguicidas en torta (lote, sacos, origen/contramuestra).",
    kind: "muestreo",
    storageKey: "romex_micro_plaguicidas",
    ready: true,
    chartSeries: [],
    parrillasDefault: [],
  },
  {
    slug: "recuperaciones",
    title: "Recuperaciones",
    short: "Diluciones 2ª–6ª · ambientes",
    description: "Recuperaciones y muestras especiales (diluciones 2ª–6ª) con gráfico por rango/mes.",
    kind: "dilucion",
    storageKey: "romex_micro_recuperaciones",
    ready: true,
    chartSeries: ["rtaw", "mohos"],
    parrillasDefault: [],
  },
  {
    slug: "control-temperatura",
    title: "Control de temperatura",
    short: "Tanque · T° · diferencia · origen",
    description: "Control de temperatura: código y # tanque, hora, T° tanque/termómetro, diferencia, origen de grano y responsable.",
    kind: "temperatura",
    storageKey: "romex_micro_control_temperatura",
    ready: true,
    chartSeries: [],
    parrillasDefault: [],
  },
];

export function getMicroModule(slug: string): MicroModuleDef | undefined {
  return MICRO_MODULES.find((m) => m.slug === slug);
}

export const MICRO_SLUGS = MICRO_MODULES.map((m) => m.slug);
