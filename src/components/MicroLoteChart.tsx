"use client";

import { useMemo, useState } from "react";
import type { MicroRow } from "@/lib/micro-types";
import { assayToChart } from "@/lib/micro-types";

export type ChartKind = "bar" | "line" | "pie";

interface Props {
  lote?: string;
  title?: string;
  rows: MicroRow[];
  height?: number;
  xKey?: "parrilla" | "fecha" | "lote" | "label";
  labels?: string[];
  showTypeSelector?: boolean;
  defaultType?: ChartKind;
}

function fmtDateShort(iso: string): string {
  if (!iso || iso.length < 10) return iso || "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}`;
}

/** Gráfico RTAW + Mohos: barras, líneas o circular. */
export default function MicroLoteChart({
  lote,
  title,
  rows,
  height = 220,
  xKey = "parrilla",
  labels: labelsProp,
  showTypeSelector = true,
  defaultType = "bar",
}: Props) {
  const [kind, setKind] = useState<ChartKind>(defaultType);

  const ordered = useMemo(() => {
    const list = [...rows];
    if (xKey === "parrilla") list.sort((a, b) => a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true }));
    else if (xKey === "fecha") list.sort((a, b) => (a.fechaAnalisis || "").localeCompare(b.fechaAnalisis || ""));
    else if (xKey === "lote") list.sort((a, b) => (a.lote || "").localeCompare(b.lote || ""));
    return list;
  }, [rows, xKey]);

  const labels = useMemo(() => {
    if (labelsProp?.length) return labelsProp;
    return ordered.map((r) => {
      if (xKey === "fecha") return fmtDateShort(r.fechaAnalisis);
      if (xKey === "lote") return r.lote || "—";
      return r.parrilla || r.codigoMuestra || r.numTanque || "—";
    });
  }, [ordered, labelsProp, xKey]);

  const rtaw = ordered.map((r) => assayToChart(r.rtaw));
  const mohos = ordered.map((r) => assayToChart(r.mohos));

  const nums = [...rtaw, ...mohos].filter((n): n is number => n != null && Number.isFinite(n));
  const maxY = Math.max(10, ...nums, 0) * 1.15 || 10;

  const pad = { top: 28, right: 12, bottom: 40, left: 48 };
  const W = 560;
  const H = height;
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const n = Math.max(labels.length, 1);
  const groupW = innerW / n;
  const barW = Math.min(18, groupW * 0.32);

  const yScale = (v: number) => pad.top + innerH - (v / maxY) * innerH;
  const xCenter = (i: number) => pad.left + groupW * i + groupW / 2;

  const ticks = 4;
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => Math.round((maxY / ticks) * i));

  const heading = title || (lote ? `Resultados · Lote ${lote}` : "Resultados");

  const sumRtaw = rtaw.reduce((a, v) => a + (v ?? 0), 0);
  const sumMohos = mohos.reduce((a, v) => a + (v ?? 0), 0);
  const pieTotal = sumRtaw + sumMohos || 1;

  const pieSlice = (start: number, fraction: number, color: string, label: string, value: number) => {
    if (fraction <= 0) return null;
    const r = Math.min(innerW, innerH) / 2 - 8;
    const cx = pad.left + innerW / 2;
    const cy = pad.top + innerH / 2;
    const a0 = start * Math.PI * 2 - Math.PI / 2;
    const a1 = (start + fraction) * Math.PI * 2 - Math.PI / 2;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const large = fraction > 0.5 ? 1 : 0;
    const d = `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} Z`;
    return (
      <g key={label}>
        <path d={d} fill={color} opacity={0.9} />
        <title>{`${label}: ${value}`}</title>
      </g>
    );
  };

  const linePath = (vals: (number | null)[]) => {
    const pts: string[] = [];
    vals.forEach((v, i) => {
      if (v == null) return;
      pts.push(`${pts.length ? "L" : "M"} ${xCenter(i)} ${yScale(v)}`);
    });
    return pts.join(" ");
  };

  return (
    <div
      className="w-full overflow-x-auto rounded-2xl border p-3 sm:p-4"
      style={{
        background: "var(--md-surface-container-lowest)",
        borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
        <p className="text-[13px] font-medium" style={{ color: "var(--md-on-surface)" }}>
          {heading}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {showTypeSelector && (
            <div className="flex rounded-full border overflow-hidden text-[11px] font-medium" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
              {([
                ["bar", "Barras"],
                ["line", "Líneas"],
                ["pie", "Circular"],
              ] as const).map(([k, lab]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className="px-2.5 py-1"
                  style={
                    kind === k
                      ? { background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)" }
                      : { color: "var(--md-on-surface-variant)" }
                  }
                >
                  {lab}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--md-on-surface-variant)" }}>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "var(--md-primary)" }} />
              RTAW
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "#e67e22" }} />
              Mohos
            </span>
          </div>
        </div>
      </div>

      {ordered.length === 0 ? (
        <p className="text-[13px] py-10 text-center" style={{ color: "var(--md-on-surface-variant)" }}>
          Sin datos para graficar
        </p>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={heading}>
          {kind !== "pie" &&
            yTicks.map((t) => {
              const y = yScale(t);
              return (
                <g key={t}>
                  <line
                    x1={pad.left}
                    x2={W - pad.right}
                    y1={y}
                    y2={y}
                    stroke="color-mix(in srgb, var(--md-outline-variant) 70%, transparent)"
                    strokeWidth={1}
                  />
                  <text x={pad.left - 8} y={y + 3} textAnchor="end" fontSize={10} fill="var(--md-on-surface-variant)">
                    {t}
                  </text>
                </g>
              );
            })}

          {kind === "bar" &&
            ordered.map((_, i) => {
              const cx = xCenter(i);
              const rv = rtaw[i];
              const mv = mohos[i];
              return (
                <g key={i}>
                  {rv != null && (
                    <rect
                      x={cx - barW - 1}
                      y={yScale(rv)}
                      width={barW}
                      height={Math.max(0, pad.top + innerH - yScale(rv))}
                      fill="var(--md-primary)"
                      rx={2}
                    />
                  )}
                  {mv != null && (
                    <rect
                      x={cx + 1}
                      y={yScale(mv)}
                      width={barW}
                      height={Math.max(0, pad.top + innerH - yScale(mv))}
                      fill="#e67e22"
                      rx={2}
                    />
                  )}
                  <text x={cx} y={H - 10} textAnchor="middle" fontSize={9} fill="var(--md-on-surface-variant)">
                    {labels[i]}
                  </text>
                </g>
              );
            })}

          {kind === "line" && (
            <>
              <path d={linePath(rtaw)} fill="none" stroke="var(--md-primary)" strokeWidth={2.5} />
              <path d={linePath(mohos)} fill="none" stroke="#e67e22" strokeWidth={2.5} />
              {ordered.map((_, i) => (
                <g key={i}>
                  {rtaw[i] != null && <circle cx={xCenter(i)} cy={yScale(rtaw[i]!)} r={3.5} fill="var(--md-primary)" />}
                  {mohos[i] != null && <circle cx={xCenter(i)} cy={yScale(mohos[i]!)} r={3.5} fill="#e67e22" />}
                  <text x={xCenter(i)} y={H - 10} textAnchor="middle" fontSize={9} fill="var(--md-on-surface-variant)">
                    {labels[i]}
                  </text>
                </g>
              ))}
            </>
          )}

          {kind === "pie" && (
            <>
              {pieSlice(0, sumRtaw / pieTotal, "var(--md-primary)", "RTAW", sumRtaw)}
              {pieSlice(sumRtaw / pieTotal, sumMohos / pieTotal, "#e67e22", "Mohos", sumMohos)}
              <text x={pad.left + innerW / 2} y={H - 12} textAnchor="middle" fontSize={11} fill="var(--md-on-surface-variant)">
                RTAW {Math.round(sumRtaw)} · Mohos {Math.round(sumMohos)}
              </text>
            </>
          )}
        </svg>
      )}
    </div>
  );
}
