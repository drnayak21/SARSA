import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "../../lib/utils";

export interface ChartPoint {
  x: number;
  y: number;
}

export interface ChartSeries {
  id: string;
  label: string;
  /** Any CSS colour, normally a design token such as "var(--primary-glow)". */
  color: string;
  points: ChartPoint[];
  dashed?: boolean;
  area?: boolean;
}

interface Props {
  series: ChartSeries[];
  height?: number;
  xFormat?: (x: number) => string;
  yFormat?: (y: number) => string;
  yDomain?: [number, number];
  xTicks?: number;
  yTicks?: number;
  className?: string;
  ariaLabel: string;
  emptyLabel?: string;
  /** Axis titles, drawn under the X axis and beside the Y axis. */
  xLabel?: string;
  yLabel?: string;
}

const BASE_PAD = { top: 12, right: 14, bottom: 28, left: 44 };
const DRAW_MS = 1600;

function niceDomain(min: number, max: number): [number, number] {
  if (min === max) return [min - 1, max + 1];
  const span = max - min;
  const step = Math.pow(10, Math.floor(Math.log10(span)));
  const unit = span / step > 5 ? step : step / 2;
  return [Math.floor(min / unit) * unit, Math.ceil(max / unit) * unit];
}

export function LineChart({
  series,
  height = 240,
  xFormat = String,
  yFormat = String,
  yDomain,
  xTicks = 5,
  yTicks = 5,
  className,
  ariaLabel,
  emptyLabel = "No data yet",
  xLabel,
  yLabel,
}: Props) {
  const PAD = {
    ...BASE_PAD,
    bottom: BASE_PAD.bottom + (xLabel ? 20 : 0),
    left: BASE_PAD.left + (yLabel ? 18 : 0),
  };
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const gradientId = useId();
  // 0..1 share of the plot revealed, so curves draw from left to right.
  const [drawn, setDrawn] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w) setWidth(w);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const all = useMemo(() => series.flatMap((s) => s.points), [series]);
  const hasData = all.length > 0;

  useEffect(() => {
    if (!inView || !hasData) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDrawn(1);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DRAW_MS);
      setDrawn(1 - Math.pow(1 - t, 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, hasData]);

  const { x0, x1, y0, y1 } = useMemo(() => {
    if (!hasData) return { x0: 0, x1: 1, y0: 0, y1: 1 };
    const xs = all.map((p) => p.x);
    const ys = all.map((p) => p.y);
    const [lo, hi] = yDomain ?? niceDomain(Math.min(...ys), Math.max(...ys));
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    return { x0: minX, x1: maxX === minX ? minX + 1 : maxX, y0: lo, y1: hi };
  }, [all, hasData, yDomain]);

  const innerW = Math.max(10, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const sx = (x: number) => PAD.left + ((x - x0) / (x1 - x0)) * innerW;
  const sy = (y: number) => PAD.top + innerH - ((y - y0) / (y1 - y0)) * innerH;

  const ticks = (a: number, b: number, n: number) =>
    Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

  const hover = useMemo(() => {
    if (hoverX === null || !hasData) return null;
    const rows = series
      .map((s) => {
        let best: ChartPoint | undefined;
        for (const p of s.points) {
          if (!best || Math.abs(p.x - hoverX) < Math.abs(best.x - hoverX)) best = p;
        }
        return best ? { series: s, point: best } : null;
      })
      .filter((r) => r !== null);
    const anchor = rows[0];
    return anchor ? { x: anchor.point.x, rows } : null;
  }, [hoverX, series, hasData]);

  const move = (clientX: number, target: SVGSVGElement) => {
    const rect = target.getBoundingClientRect();
    const ratio = (clientX - rect.left - PAD.left) / innerW;
    setHoverX(x0 + Math.min(1, Math.max(0, ratio)) * (x1 - x0));
  };

  return (
    <div ref={wrap} className={cn("relative w-full select-none", className)}>
      <svg
        width="100%"
        height={height}
        role="img"
        aria-label={ariaLabel}
        className="block touch-pan-y font-mono text-[11px]"
        onPointerMove={(e) => move(e.clientX, e.currentTarget)}
        onPointerDown={(e) => move(e.clientX, e.currentTarget)}
        onPointerLeave={() => setHoverX(null)}
      >
        {ticks(y0, y1, yTicks).map((t) => (
          <g key={`y${t}`}>
            <line
              x1={PAD.left}
              x2={PAD.left + innerW}
              y1={sy(t)}
              y2={sy(t)}
              stroke="var(--border)"
            />
            <text x={PAD.left - 10} y={sy(t) + 4} textAnchor="end" fill="var(--muted-foreground)">
              {yFormat(t)}
            </text>
          </g>
        ))}
        {ticks(x0, x1, xTicks).map((t, i) => (
          <g key={`x${t}`}>
            <line
              x1={sx(t)}
              x2={sx(t)}
              y1={PAD.top}
              y2={PAD.top + innerH}
              stroke="var(--border)"
              opacity={0.6}
            />
            <text
              x={sx(t)}
              y={PAD.top + innerH + 20}
              textAnchor={i === 0 ? "start" : i === xTicks ? "end" : "middle"}
              fill="var(--muted-foreground)"
            >
              {xFormat(t)}
            </text>
          </g>
        ))}

        {xLabel && (
          <text
            x={PAD.left + innerW / 2}
            y={height - 6}
            textAnchor="middle"
            fill="var(--foreground)"
            fillOpacity={0.8}
          >
            {xLabel}
          </text>
        )}
        {yLabel && (
          <text
            transform={`translate(12 ${PAD.top + innerH / 2}) rotate(-90)`}
            textAnchor="middle"
            fill="var(--foreground)"
            fillOpacity={0.8}
          >
            {yLabel}
          </text>
        )}

        <defs>
          <clipPath id={`${gradientId}-draw`}>
            <rect x={PAD.left - 4} y={0} width={(innerW + 8) * drawn} height={height} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${gradientId}-draw)`} data-drawn={drawn === 1}>
        {series.map((s) => {
          if (s.points.length === 0) return null;
          const line = s.points.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");
          const first = s.points[0];
          const last = s.points[s.points.length - 1];
          const id = `${gradientId}-${s.id}`;
          return (
            <g key={s.id}>
              {s.area && first && last && (
                <>
                  <defs>
                    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor={s.color} stopOpacity="0.5" />
                      <stop offset="1" stopColor={s.color} stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <polygon
                    points={`${sx(first.x)},${sy(y0)} ${line} ${sx(last.x)},${sy(y0)}`}
                    fill={`url(#${id})`}
                  />
                </>
              )}
              <polyline
                points={line}
                fill="none"
                stroke={s.color}
                strokeWidth={s.dashed ? 1.5 : 2}
                strokeDasharray={s.dashed ? "6 6" : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>
          );
        })}
        </g>

        {hover && (
          <g pointerEvents="none">
            <line
              x1={sx(hover.x)}
              x2={sx(hover.x)}
              y1={PAD.top}
              y2={PAD.top + innerH}
              stroke="var(--lavender)"
              strokeDasharray="3 4"
            />
            {hover.rows.map((r) => (
              <circle
                key={r.series.id}
                cx={sx(r.point.x)}
                cy={sy(r.point.y)}
                r={4}
                fill="var(--background)"
                stroke={r.series.color}
                strokeWidth={2}
              />
            ))}
          </g>
        )}
      </svg>

      {!hasData && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs text-muted-foreground">
          {emptyLabel}
        </div>
      )}

      {hover && (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-md border bg-popover px-3 py-2 text-xs shadow-lg"
          style={
            sx(hover.x) > width / 2
              ? { right: width - sx(hover.x) + 12 }
              : { left: sx(hover.x) + 12 }
          }
        >
          <div className="mb-1 font-mono text-muted-foreground">{xFormat(hover.x)}</div>
          {hover.rows.map((r) => (
            <div key={r.series.id} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="size-2 rounded-full" style={{ backgroundColor: r.series.color }} />
                {r.series.label}
              </span>
              <span className="font-mono text-foreground">{yFormat(r.point.y)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChartLegend({ series }: { series: Pick<ChartSeries, "id" | "label" | "color">[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
      {series.map((s) => (
        <li key={s.id} className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
          {s.label}
        </li>
      ))}
    </ul>
  );
}
