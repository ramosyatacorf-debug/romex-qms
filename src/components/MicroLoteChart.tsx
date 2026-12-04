"use client";

import type { MicroRow } from "@/lib/micro-types";
import { assayToChart } from "@/lib/micro-types";

interface Props {
  lote: string;
  rows: MicroRow[];
  height?: number;
}

/** Gráfico de barras agrupadas RTAW + Mohos por parrilla (sin dependencias externas). */
export default function MicroLoteChart({ lote, rows, height = 220 }: Props) {
  const ordered = [...rows].sort((a, b) => a.parrilla.localeCompare(b.parrilla, undefined, { numeric: true }));
  const labels = ordered.map((r) => r.parrilla || "—");
  const rtaw = ordered.map((r) => assayToChart(r.rtaw));
  const mohos = ordered.map((r) => assayToChart(r.mohos));

  const nums = [...rtaw, ...mohos].filter((n): n is number => n != null && Number.isFinite(n));
  const maxY = Math.max(10, ...nums, 0) * 1.15 || 10;

  const pad = { top: 28, right: 12, bottom: 36, left: 48 };
  const W = 560;
  const H = height;
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const n = Math.max(labels.length, 1);
  const groupW = innerW / n;
  const barW = Math.min(18, groupW * 0.32);

  const yScale = (v: number) => pad.top + innerH - (v / maxY) * innerH;

  const ticks = 4;
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => Math.round((maxY / ticks) * i));

  return (
    <div
      className="w-full overflow-x-auto rounded-2xl border p-3 sm:p-4"
      style={{
        background: "var(--md-surface-container-lowest)",
        borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
      }}
    >
      <div className="flex items-center justify-between gap-3 mb-2 px-1">
        <p className="text-[13px] font-medium" style={{ color: "var(--md-on-surface)" }}>
          Resultados · Lote {lote}
        </p>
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

      {ordered.length === 0 ? (
        <p className="text-[13px] py-10 text-center" style={{ color: "var(--md-on-surface-variant)" }}>
          Sin datos para graficar
        </p>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Gráfico RTAW y Mohos del lote ${lote}`}>
          {yTicks.map((t) => {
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

          {labels.map((lab, i) => {
            const cx = pad.left + groupW * i + groupW / 2;
            const r = rtaw[i];
            const m = mohos[i];
            const x1 = cx - barW - 2;
            const x2 = cx + 2;
            return (
              <g key={`${lab}-${i}`}>
                {r != null && (
                  <rect
                    x={x1}
                    y={yScale(r)}
                    width={barW}
                    height={Math.max(0, yScale(0) - yScale(r))}
                    rx={3}
                    fill="var(--md-primary)"
                    opacity={0.92}
                  >
                    <title>{`RTAW ${lab}: ${r}`}</title>
                  </rect>
                )}
                {m != null && (
                  <rect
                    x={x2}
                    y={yScale(m)}
                    width={barW}
                    height={Math.max(0, yScale(0) - yScale(m))}
                    rx={3}
                    fill="#e67e22"
                    opacity={0.9}
                  >
                    <title>{`Mohos ${lab}: ${m}`}</title>
                  </rect>
                )}
                <text
                  x={cx}
                  y={H - 12}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--md-on-surface-variant)"
                >
                  {lab}
                </text>
              </g>
            );
          })}

          <text
            x={14}
            y={pad.top - 10}
            fontSize={10}
            fill="var(--md-on-surface-variant)"
          >
            UFC/g
          </text>
        </svg>
      )}
    </div>
  );
}
