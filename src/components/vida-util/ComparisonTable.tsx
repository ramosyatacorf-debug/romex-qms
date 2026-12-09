"use client";

import { Save } from "lucide-react";
import { formatVal } from "@/lib/vida-util/helpers";
import type { ParamDef, RecordRow } from "@/lib/vida-util/types";

interface ComparisonTableProps {
  baseline: RecordRow;
  compRecord: RecordRow;
  params: ParamDef[];
  compareYear: number;
  compareMonth: string;
  toast: string;
  onSave: () => void;
}

export default function ComparisonTable({
  baseline,
  compRecord,
  params,
  compareYear,
  compareMonth,
  toast,
  onSave,
}: ComparisonTableProps) {
  return (
    <section className="md-card overflow-hidden">
      <div
        className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}
      >
        <div>
          <h3 className="text-[13.5px] font-bold text-[var(--md-on-surface)]">
            Comparativa y edición del mes seleccionado
          </h3>
          <p className="text-[12px] text-[var(--md-on-surface-variant)]">
            El punto de partida es fijo (no editable). Puedes editar los valores del año y mes
            seleccionado.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11.5px] font-semibold text-[var(--md-on-surface-variant)] bg-[var(--md-surface-container)] px-2.5 py-1 rounded-lg">
            Base fija vs. {compareMonth} {compareYear}
          </span>
          <button
            type="button"
            onClick={onSave}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[12.5px] font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition"
          >
            <Save size={14} /> Guardar cambios
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table
          className="min-w-full divide-y text-[12.5px] sm:text-[13px]"
          style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)" }}
        >
          <thead style={{ background: "var(--md-surface-container)" }}>
            <tr>
              <th className="px-3 py-2.5 text-left font-semibold text-[var(--md-on-surface-variant)]">
                Serie
              </th>
              <th className="px-3 py-2.5 text-left font-semibold text-[var(--md-on-surface-variant)]">
                Año / Mes
              </th>
              <th className="px-3 py-2.5 text-left font-semibold text-[var(--md-on-surface-variant)]">
                Lote
              </th>
              {params.map((p) => (
                <th
                  key={p.key}
                  className="px-3 py-2.5 text-left font-semibold text-[var(--md-on-surface-variant)]"
                >
                  {p.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody
            className="divide-y bg-[var(--md-surface-container-lowest)]"
            style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 35%, transparent)" }}
          >
            <tr className="bg-blue-50/50">
              <td className="px-3 py-2.5">
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                  Fijo (No editable)
                </span>
              </td>
              <td className="px-3 py-2.5 font-medium text-[var(--md-on-surface)]">
                {baseline.year} · {baseline.month}
              </td>
              <td className="px-3 py-2.5 font-mono text-[var(--md-on-surface)]">{baseline.lot}</td>
              {params.map((p) => (
                <td
                  key={p.key}
                  className="px-3 py-2.5 font-mono font-semibold text-[var(--md-on-surface)]"
                >
                  {formatVal(baseline, p.key)}
                </td>
              ))}
            </tr>

            <tr className="bg-rose-50/40">
              <td className="px-3 py-2.5">
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-100 text-rose-800 border border-rose-200">
                  Editable ({compareMonth} {compareYear})
                </span>
              </td>
              <td className="px-3 py-2.5 font-medium text-[var(--md-on-surface)]">
                {compareYear} · {compareMonth}
              </td>
              <td className="px-3 py-2.5">
                <input
                  id="inlineLotInput"
                  type="text"
                  defaultValue={compRecord.lot}
                  key={`lot-${compRecord.lot}-${compareYear}-${compareMonth}`}
                  className="w-28 rounded-lg border px-2 py-1 text-[12px] font-mono bg-white focus:ring-2 focus:ring-[var(--md-primary)]"
                  style={{ borderColor: "var(--md-outline)" }}
                />
              </td>
              {params.map((p) => {
                const curVal = (compRecord as unknown as Record<string, unknown>)[p.key];
                const val = typeof curVal === "number" ? curVal : "";
                const placeholder = compRecord.ltFlags?.[p.key] || "—";
                return (
                  <td key={p.key} className="px-3 py-2.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      data-param-key={p.key}
                      defaultValue={val === "" ? "" : String(val)}
                      placeholder={placeholder}
                      key={`${p.key}-${compRecord.lot}-${compareYear}-${compareMonth}`}
                      className="inline-param-input w-20 rounded-lg border px-2 py-1 text-[12px] font-mono bg-white focus:ring-2 focus:ring-[var(--md-primary)]"
                      style={{ borderColor: "var(--md-outline)" }}
                    />
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      {toast && (
        <div className="px-5 py-2 bg-emerald-50 border-t border-emerald-200 text-[12px] font-semibold text-emerald-800">
          {toast}
        </div>
      )}
    </section>
  );
}
