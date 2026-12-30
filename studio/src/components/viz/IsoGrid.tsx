import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "../../lib/utils";

export type Cell = readonly [row: number, col: number];

interface Props {
  rows: number;
  cols: number;
  agent: Cell;
  goal: Cell;
  obstacles?: readonly Cell[];
  /** Cells the agent has visited, oldest first, ending at the agent. */
  trail?: readonly Cell[];
  /** Latest reward to float above the agent; change `key` to replay it. */
  reward?: { key: number | string; value: number } | null;
  goalLabel?: string;
  showLabels?: boolean;
  /** Half width of a tile in SVG units. */
  tile?: number;
  className?: string;
  ariaLabel: string;
}

/**
 * Isometric Gridworld drawn as SVG. Purely presentational: it renders whatever
 * positions it is given, whether they come from the backend or a preview.
 */
export function IsoGrid({
  rows,
  cols,
  agent,
  goal,
  obstacles = [],
  trail = [],
  reward = null,
  goalLabel = "Goal",
  showLabels = true,
  tile = 48,
  className,
  ariaLabel,
}: Props) {
  const uid = useId();
  const a = tile;
  const b = tile * 0.56;
  const slab = tile * 0.42;
  const cubeH = tile * 0.8;

  const center = ([r, c]: Cell): [number, number] => [(c - r) * a, (c + r + 1) * b];
  const diamond = (cx: number, cy: number, k: number, lift = 0) =>
    [
      [cx, cy - b * k - lift],
      [cx + a * k, cy - lift],
      [cx, cy + b * k - lift],
      [cx - a * k, cy - lift],
    ] as const;
  const pts = (list: readonly (readonly [number, number])[]) =>
    list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

  const left: [number, number] = [-rows * a, rows * b];
  const bottom: [number, number] = [(cols - rows) * a, (rows + cols) * b];
  const right: [number, number] = [cols * a, cols * b];

  const marginTop = cubeH + (showLabels ? 70 : 24);
  const viewBox = [
    left[0] - 16,
    -marginTop,
    right[0] - left[0] + 32 + (showLabels ? 40 : 0),
    bottom[1] + slab + marginTop + 16,
  ].join(" ");

  const tiles: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [cx, cy] = center([r, c]);
      tiles.push(
        <polygon
          key={`${r}-${c}`}
          points={pts(diamond(cx, cy, 0.95))}
          fill={`url(#${uid}-tile)`}
          stroke="var(--foreground)"
          strokeOpacity={0.07}
        />,
      );
    }
  }

  const seams: ReactNode[] = [];
  for (let c = 1; c < cols; c++) {
    const x = left[0] + c * a;
    const y = left[1] + c * b;
    seams.push(<line key={`l${c}`} x1={x} y1={y} x2={x} y2={y + slab} />);
  }
  for (let r = 1; r < rows; r++) {
    const x = bottom[0] + r * a;
    const y = bottom[1] - r * b;
    seams.push(<line key={`r${r}`} x1={x} y1={y} x2={x} y2={y + slab} />);
  }

  const cube = (cell: Cell, key: string) => {
    const [cx, cy] = center(cell);
    const base = diamond(cx, cy, 0.62);
    const top = diamond(cx, cy, 0.62, cubeH);
    return (
      <g key={key} stroke="var(--foreground)" strokeOpacity={0.45} strokeLinejoin="round">
        <polygon points={pts([base[3], base[2], top[2], top[3]])} fill="var(--muted-foreground)" fillOpacity={0.55} />
        <polygon points={pts([base[2], base[1], top[1], top[2]])} fill="var(--muted-foreground)" fillOpacity={0.8} />
        <polygon points={pts(top)} fill="var(--lavender)" fillOpacity={0.9} />
      </g>
    );
  };

  const [gx, gy] = center(goal);
  const goalNode = (
    <g key="goal">
      <ellipse cx={gx} cy={gy} rx={a * 1.1} ry={b * 1.1} fill={`url(#${uid}-goal-glow)`} />
      <polygon points={pts(diamond(gx, gy, 0.7))} fill="var(--gold)" fillOpacity={0.35} />
      <polygon
        points={pts(diamond(gx, gy, 0.7, 6))}
        fill="var(--gold)"
        stroke="var(--foreground)"
        strokeOpacity={0.5}
      />
      <line x1={gx} y1={gy - 6} x2={gx} y2={gy - cubeH - 14} stroke="var(--gold)" strokeWidth={2.5} />
      <polygon
        points={pts([
          [gx, gy - cubeH - 14],
          [gx + a * 0.42, gy - cubeH - 4],
          [gx, gy - cubeH + 8],
        ])}
        fill="var(--gold)"
      />
      {showLabels && (
        <g className="font-mono" fill="var(--foreground)" fontSize={13}>
          <path
            d={`M ${gx + a * 0.3} ${gy - cubeH - 8} l 34 -34 h 96`}
            fill="none"
            stroke="var(--foreground)"
            strokeOpacity={0.7}
          />
          <text x={gx + a * 0.3 + 44} y={gy - cubeH - 50}>
            {goalLabel}
          </text>
        </g>
      )}
    </g>
  );

  // The ball glides between cells; the trail's last point is the ball's own
  // position, so the line is laid down behind the ball and never ahead of it.
  const target = center(agent);
  const [pos, setPos] = useState<[number, number]>(target);
  const posRef = useRef(pos);
  const [tx, ty] = target;
  useEffect(() => {
    const from = posRef.current;
    const far = Math.hypot(tx - from[0], ty - from[1]) > a * 2.6;
    if (far || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      posRef.current = [tx, ty];
      setPos([tx, ty]);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 380);
      const e = 1 - Math.pow(1 - t, 3);
      const next: [number, number] = [from[0] + (tx - from[0]) * e, from[1] + (ty - from[1]) * e];
      posRef.current = next;
      setPos(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [tx, ty, a]);
  const [ax, ay] = pos;
  const trailPoints: (readonly [number, number])[] =
    trail.length > 1 ? [...trail.slice(0, -1).map(center), pos] : [];
  const radius = a * 0.3;
  const agentNode = (
    <g
      key="agent"
      transform={`translate(${ax.toFixed(2)} ${ay.toFixed(2)})`}
    >
      <ellipse rx={a * 0.9} ry={b * 0.9} fill={`url(#${uid}-agent-glow)`} className="animate-agent-pulse" />
      <ellipse rx={radius * 0.9} ry={radius * 0.4} fill="var(--background)" opacity={0.6} />
      <circle cy={-radius * 0.95} r={radius} fill={`url(#${uid}-agent)`} />
      {showLabels && (
        <g className="font-mono" fill="var(--foreground)" fontSize={13}>
          <path
            d={`M ${-radius * 0.5} ${-radius * 1.7} l -70 -92 h -52`}
            fill="none"
            stroke="var(--foreground)"
            strokeOpacity={0.7}
          />
          <text x={-radius * 0.5 - 122} y={-radius * 1.7 - 100}>
            Agent
          </text>
        </g>
      )}
      {reward && (
        <text
          key={reward.key}
          y={-radius * 2.6}
          textAnchor="middle"
          fontSize={15}
          fontWeight={700}
          className="animate-reward-pop font-mono"
          fill={reward.value > 0 ? "var(--gold)" : "var(--foreground)"}
        >
          {reward.value > 0 ? `+${reward.value}` : reward.value}
        </text>
      )}
    </g>
  );

  const objects = [
    ...obstacles.map((cell, i) => ({ depth: cell[0] + cell[1], node: cube(cell, `cube-${i}`) })),
    { depth: goal[0] + goal[1] - 0.2, node: goalNode },
    { depth: agent[0] + agent[1] + 0.1, node: agentNode },
  ].sort((p, q) => p.depth - q.depth);

  return (
    <svg viewBox={viewBox} role="img" aria-label={ariaLabel} className={cn("h-auto w-full", className)}>
      <defs>
        <linearGradient id={`${uid}-tile`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--tile)" />
          <stop offset="1" stopColor="var(--tile-edge)" />
        </linearGradient>
        <radialGradient id={`${uid}-agent`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="oklch(0.97 0 0)" />
          <stop offset="0.5" stopColor="var(--trail)" />
          <stop offset="1" stopColor="var(--trail)" />
        </radialGradient>
        <radialGradient id={`${uid}-agent-glow`}>
          <stop offset="0" stopColor="var(--trail)" stopOpacity="0.7" />
          <stop offset="1" stopColor="var(--trail)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-goal-glow`}>
          <stop offset="0" stopColor="var(--gold)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
        </radialGradient>
      </defs>

      <polygon
        points={pts([left, bottom, [bottom[0], bottom[1] + slab], [left[0], left[1] + slab]])}
        fill="var(--tile-edge)"
      />
      <polygon
        points={pts([bottom, right, [right[0], right[1] + slab], [bottom[0], bottom[1] + slab]])}
        fill="var(--tile)"
        fillOpacity={0.75}
      />
      <g stroke="var(--background)" strokeOpacity={0.55}>{seams}</g>
      {tiles}

      {trailPoints.length > 1 && (
        <g
          data-testid="agent-trail"
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
          stroke="var(--trail)"
        >
          <polyline points={pts(trailPoints)} strokeWidth={9} strokeOpacity={0.25} />
          <polyline points={pts(trailPoints)} strokeWidth={3} />
        </g>
      )}

      {objects.map((o) => o.node)}
    </svg>
  );
}
