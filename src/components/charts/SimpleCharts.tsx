"use client";

import { useMemo, useState } from "react";

/* ─── Tipos ─────────────────────────────────────────────────────────────── */

export type ChartPoint = { label: string; value: number };

export type DonutSlice = {
  label: string;
  value: number;
  color: string;
};

/* ─── Utilidades ────────────────────────────────────────────────────────── */

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function arcPath(cx: number, cy: number, r: number, start: number, end: number) {
  const s = polar(cx, cy, r, end);
  const e = polar(cx, cy, r, start);
  const large = end - start <= 180 ? "0" : "1";
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 0 ${e.x} ${e.y}`;
}

/* ─── LineChart ─────────────────────────────────────────────────────────── */

interface LineChartProps {
  data: ChartPoint[];
  height?: number;
  color?: string;
  showDots?: boolean;
  className?: string;
}

export function LineChart({
  data,
  height = 160,
  color = "var(--md-primary)",
  showDots = true,
  className = "",
}: LineChartProps) {
  const [hover, setHover] = useState<number | null>(null);

  const { path, area, points, maxY, minY } = useMemo(() => {
    if (!data.length) {
      return { path: "", area: "", points: [] as { x: number; y: number; p: ChartPoint }[], maxY: 1, minY: 0 };
    }
    const vals = data.map((d) => d.value);
    const maxY = Math.max(...vals, 1);
    const minY = Math.min(...vals, 0);
    const range = maxY - minY || 1;
    const padX = 12;
    const padY = 16;
    const w = 100; // viewBox width units
    const h = 100;
    const usableW = w - padX * 2;
    const usableH = h - padY * 2;

    const pts = data.map((p, i) => {
      const x = padX + (data.length === 1 ? usableW / 2 : (i / (data.length - 1)) * usableW);
      const y = padY + usableH - ((p.value - minY) / range) * usableH;
      return { x, y, p };
    });

    const pathD = pts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`).join(" ");
    const areaD =
      pathD +
      ` L ${pts[pts.length - 1].x.toFixed(2)} ${(padY + usableH).toFixed(2)}` +
      ` L ${pts[0].x.toFixed(2)} ${(padY + usableH).toFixed(2)} Z`;

    return { path: pathD, area: areaD, points: pts, maxY, minY };
  }, [data]);

  if (!data.length) {
    return (
      <div className={`flex items-center justify-center text-[13px] ${className}`} style={{ height, color: "var(--md-on-surface-variant)" }}>
        Sin datos
      </div>
    );
  }

  return (
    <div className={`relative w-full ${className}`} style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full overflow-visible">
        {/* grid lines */}
        {[0.25, 0.5, 0.75].map((t) => (
          <line
            key={t}
            x1="12"
            x2="88"
            y1={16 + (100 - 32) * (1 - t)}
            y2={16 + (100 - 32) * (1 - t)}
            stroke="var(--md-outline-variant)"
            strokeOpacity="0.45"
            strokeWidth="0.4"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        {/* area fill */}
        <path d={area} fill={color} fillOpacity="0.12" />

        {/* line */}
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* dots + hit areas */}
        {showDots &&
          points.map((pt, i) => (
            <g key={i}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hover === i ? 2.8 : 1.8}
                fill={color}
                stroke="var(--md-surface-container-lowest)"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
                className="transition-all duration-150"
              />
              {/* invisible larger hit target */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r="6"
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
            </g>
          ))}
      </svg>

      {/* tooltip */}
      {hover != null && points[hover] && (
        <div
          className="absolute pointer-events-none z-10 px-2.5 py-1.5 rounded-lg text-[12px] font-medium shadow-md"
          style={{
            left: `${clamp(points[hover].x, 8, 92)}%`,
            top: `${clamp(points[hover].y - 8, 4, 80)}%`,
            transform: "translate(-50%, -100%)",
            background: "var(--md-surface-container-highest)",
            color: "var(--md-on-surface)",
            border: "1px solid color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
          }}
        >
          <span style={{ color: "var(--md-on-surface-variant)" }}>{points[hover].p.label}: </span>
          {points[hover].p.value.toLocaleString()}
        </div>
      )}

      {/* x labels */}
      <div className="flex justify-between px-1 mt-1">
        {data.map((d, i) => (
          <span
            key={i}
            className="text-[10px] truncate max-w-[48px] text-center"
            style={{ color: hover === i ? "var(--md-primary)" : "var(--md-on-surface-variant)" }}
          >
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─── DonutChart ────────────────────────────────────────────────────────── */

interface DonutChartProps {
  data: DonutSlice[];
  size?: number;
  thickness?: number;
  className?: string;
}

export function DonutChart({ data, size = 140, thickness = 18, className = "" }: DonutChartProps) {
  const [hover, setHover] = useState<number | null>(null);

  const total = useMemo(() => data.reduce((s, d) => s + d.value, 0) || 1, [data]);

  const slices = useMemo(() => {
    let angle = 0;
    return data.map((d) => {
      const sweep = (d.value / total) * 360;
      const start = angle;
      const end = angle + sweep;
      angle = end;
      return { ...d, start, end, pct: Math.round((d.value / total) * 100) };
    });
  }, [data, total]);

  const cx = 50;
  const cy = 50;
  const r = 42;

  if (!data.length || total === 0) {
    return (
      <div className={`flex items-center justify-center text-[13px] ${className}`} style={{ width: size, height: size, color: "var(--md-on-surface-variant)" }}>
        Sin datos
      </div>
    );
  }

  return (
    <div className={`relative inline-flex flex-col items-center ${className}`}>
      <svg width={size} height={size} viewBox="0 0 100 100" className="overflow-visible">
        {slices.map((s, i) => {
          const isHover = hover === i;
          const path = arcPath(cx, cy, r, s.start, s.end);
          return (
            <path
              key={i}
              d={path}
              fill="none"
              stroke={s.color}
              strokeWidth={isHover ? thickness + 3 : thickness}
              strokeLinecap="butt"
              className="transition-all duration-200 cursor-pointer"
              style={{ opacity: hover == null || isHover ? 1 : 0.45 }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          );
        })}
        {/* center hole visual */}
        <circle cx={cx} cy={cy} r={r - thickness / 2 - 2} fill="var(--md-surface-container-lowest)" />
      </svg>

      {/* center label */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
        style={{ width: size, height: size }}
      >
        {hover != null ? (
          <>
            <span className="text-[18px] font-semibold leading-none" style={{ color: "var(--md-on-surface)" }}>
              {slices[hover].pct}%
            </span>
            <span className="text-[11px] mt-0.5 max-w-[72px] text-center truncate" style={{ color: "var(--md-on-surface-variant)" }}>
              {slices[hover].label}
            </span>
          </>
        ) : (
          <>
            <span className="text-[18px] font-semibold leading-none" style={{ color: "var(--md-on-surface)" }}>
              {total.toLocaleString()}
            </span>
            <span className="text-[11px] mt-0.5" style={{ color: "var(--md-on-surface-variant)" }}>
              total
            </span>
          </>
        )}
      </div>

      {/* legend */}
      <ul className="mt-3 space-y-1.5 w-full">
        {slices.map((s, i) => (
          <li
            key={i}
            className="flex items-center gap-2 text-[12px] cursor-pointer"
            style={{ opacity: hover == null || hover === i ? 1 : 0.5 }}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
            <span className="flex-1 truncate" style={{ color: "var(--md-on-surface)" }}>
              {s.label}
            </span>
            <span className="font-medium tabular-nums" style={{ color: "var(--md-on-surface-variant)" }}>
              {s.value} ({s.pct}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
