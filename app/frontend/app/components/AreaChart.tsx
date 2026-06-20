"use client";

import { useId } from "react";
import { shortDate } from "@/lib/format";

export interface ChartPoint {
  t: number; // unix seconds (x)
  v: number; // value (y)
}

interface AreaChartProps {
  data: ChartPoint[];
  height?: number;
  formatValue?: (n: number) => string;
  emptyText?: string;
}

/**
 * Dependency-free SVG area chart (avoids React-19 peer issues with chart libs).
 * Renders a smooth-ish filled area + line with a Solana-green gradient, plus
 * min/max axis labels. Responsive via viewBox.
 */
export default function AreaChart({
  data,
  height = 220,
  formatValue = (n) => n.toLocaleString("en-US"),
  emptyText = "No data yet",
}: AreaChartProps) {
  const gradId = useId();
  const W = 720;
  const H = height;
  const padX = 8;
  const padY = 16;

  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center bg-surface border border-border rounded-2xl text-muted text-sm"
        style={{ height: H }}
      >
        {emptyText}
      </div>
    );
  }

  // Single point -> render a flat baseline so it isn't blank.
  const pts =
    data.length === 1
      ? [{ t: data[0].t - 1, v: data[0].v }, data[0]]
      : data;

  const xs = pts.map((p) => p.t);
  const ys = pts.map((p) => p.v);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = 0;
  const maxY = Math.max(...ys, 1);

  const sx = (t: number) =>
    padX + ((t - minX) / (maxX - minX || 1)) * (W - padX * 2);
  const sy = (v: number) =>
    H - padY - ((v - minY) / (maxY - minY || 1)) * (H - padY * 2);

  const linePath = pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.t).toFixed(1)} ${sy(p.v).toFixed(1)}`)
    .join(" ");
  const areaPath =
    `M ${sx(pts[0].t).toFixed(1)} ${(H - padY).toFixed(1)} ` +
    pts.map((p) => `L ${sx(p.t).toFixed(1)} ${sy(p.v).toFixed(1)}`).join(" ") +
    ` L ${sx(pts[pts.length - 1].t).toFixed(1)} ${(H - padY).toFixed(1)} Z`;

  const lastV = ys[ys.length - 1];

  return (
    <div className="bg-surface border border-border rounded-2xl p-4">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height={H}
        preserveAspectRatio="none"
        role="img"
        aria-label="area chart"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14f195" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke="#14f195"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
        <circle
          cx={sx(pts[pts.length - 1].t)}
          cy={sy(lastV)}
          r="3"
          fill="#14f195"
        />
      </svg>
      <div className="flex justify-between mt-2 text-[11px] text-muted font-mono">
        <span>{shortDate(minX)}</span>
        <span className="text-accent">{formatValue(maxY)}</span>
        <span>{shortDate(maxX)}</span>
      </div>
    </div>
  );
}
