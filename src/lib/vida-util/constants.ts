/** Constantes y catálogo de productos — Estudio de vida útil */

import type { MonthName, ParamDef, ProductDef } from "./types";

export const STORAGE_KEY = "romex_vida_util_multiyear_v2";

export const YEARS = [2026, 2027, 2028] as const;

export const MONTHS: readonly MonthName[] = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export const MICRO_PARAMS: readonly ParamDef[] = [
  { key: "rtamv", label: "RTAMV" },
  { key: "mohos", label: "Mohos" },
  { key: "coliformes", label: "Coliformes" },
  { key: "ecoli", label: "E. Coli" },
  { key: "enterobact", label: "Enterobact." },
  { key: "levaduras", label: "Levaduras" },
  { key: "saureus", label: "S. Aureus" },
];

export const FISICO_PARAMS: readonly ParamDef[] = [
  { key: "humedad", label: "% Humedad" },
  { key: "ph", label: "pH" },
  { key: "acidez", label: "% Acidez" },
  { key: "grasa", label: "% Grasa" },
  { key: "ceniza", label: "% Ceniza" },
  { key: "fineza", label: "% Fineza" },
];

export const PRODUCTS: ProductDef[] = [
  {
    id: "torta_cacao",
    name: "Torta de Cacao",
    baseLot: "44260304",
    startYear: 2026,
    startMonth: "Marzo",
    fq: { humedad: 2.22, ph: 5.4, ceniza: 8.3, grasa: 12.11 },
    baseline: {
      year: 2026, month: "Marzo", lot: "44260304", source: "Fijo (No editable)",
      rtamv: 863, mohos: 11, coliformes: 0, ecoli: 0, enterobact: 0, levaduras: 0, saureus: 0,
      humedad: 2.22, ph: 5.4, ceniza: 8.3, grasa: 12.11,
    },
  },
  {
    id: "torta_alcalina",
    name: "Torta Alcalina",
    baseLot: "13260318",
    startYear: 2026,
    startMonth: "Marzo",
    fq: { humedad: 3.54, ph: 6.81, ceniza: 11.6, grasa: 11.68 },
    baseline: {
      year: 2026, month: "Marzo", lot: "13260318", source: "Fijo (No editable)",
      rtamv: 40, mohos: 0, coliformes: 0, ecoli: 0, enterobact: 0, levaduras: 0, saureus: 0,
      humedad: 3.54, ph: 6.81, ceniza: 11.6, grasa: 11.68,
    },
  },
  {
    id: "manteca_cacao",
    name: "Manteca de Cacao",
    baseLot: "19260321",
    startYear: 2026,
    startMonth: "Marzo",
    fq: { humedad: 0.02, acidez: 1.64 },
    baseline: {
      year: 2026, month: "Marzo", lot: "19260321", source: "Fijo (No editable)",
      rtamv: null, mohos: null, coliformes: null, ecoli: null, enterobact: null, levaduras: null, saureus: null,
      humedad: 0.02, acidez: 1.64,
    },
  },
  {
    id: "cocoa_natural",
    name: "Cocoa Natural",
    baseLot: "11260513",
    startYear: 2026,
    startMonth: "Mayo",
    fq: { humedad: 2.49, ph: 5.39, ceniza: 8.2, grasa: 11.8, fineza: 99.49 },
    baseline: {
      year: 2026, month: "Mayo", lot: "11260513", source: "Fijo (No editable)",
      rtamv: 1238, mohos: 15, coliformes: 0, ecoli: 0, enterobact: 0, levaduras: 0, saureus: 0,
      humedad: 2.49, ph: 5.39, ceniza: 8.2, grasa: 11.8, fineza: 99.49,
    },
  },
  {
    id: "cocoa_alcalina",
    name: "Cocoa Alcalina",
    baseLot: "07260324",
    startYear: 2026,
    startMonth: "Abril",
    fq: { humedad: 2.76, ph: 6.87, ceniza: 10.3, grasa: 11.62, fineza: 98.51 },
    baseline: {
      year: 2026, month: "Abril", lot: "07260324", source: "Fijo (No editable)",
      rtamv: 1225, mohos: 0, coliformes: 0, ecoli: 0, enterobact: 0, levaduras: 0, saureus: 0,
      humedad: 2.76, ph: 6.87, ceniza: 10.3, grasa: 11.62, fineza: 98.51,
    },
  },
  {
    id: "licor_cacao",
    name: "Licor de Cacao",
    baseLot: "260516",
    startYear: 2026,
    startMonth: "Mayo",
    fq: { humedad: 0.55, ph: 5.42, ceniza: 3.9, grasa: 48.65, fineza: 99.74, acidez: 2.1 },
    baseline: {
      year: 2026, month: "Mayo", lot: "260516", source: "Fijo (No editable)",
      rtamv: 300, mohos: 0, coliformes: 0, ecoli: 0, enterobact: 0, levaduras: 0, saureus: 0,
      humedad: 0.55, ph: 5.42, ceniza: 3.9, grasa: 48.65, fineza: 99.74, acidez: 2.1,
    },
  },
];
