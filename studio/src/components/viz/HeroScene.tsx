import { useEffect, useMemo, useState } from "react";
import { IsoGrid, type Cell } from "./IsoGrid";

const SIZE = 8;
const START: Cell = [7, 2];
const GOAL: Cell = [0, 7];
const OBSTACLES: Cell[] = [
  [1, 2],
  [0, 3],
  [4, 1],
  [4, 5],
  [5, 6],
  [6, 6],
];

/** Shortest route around the obstacles, preferring a zig-zag like the artwork. */
function route(): Cell[] {
  const key = (r: number, c: number) => r * SIZE + c;
  const blocked = new Set(OBSTACLES.map(([r, c]) => key(r, c)));
  const previous = new Map<number, number>();
  const queue: Cell[] = [START];
  const seen = new Set([key(START[0], START[1])]);
  const moves: Cell[] = [
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 0],
  ];
  while (queue.length > 0) {
    const [r, c] = queue.shift() as Cell;
    if (r === GOAL[0] && c === GOAL[1]) break;
    const ordered = (r + c) % 2 === 0 ? moves : [moves[1], moves[0], moves[2], moves[3]];
    for (const move of ordered) {
      if (!move) continue;
      const nr = r + move[0];
      const nc = c + move[1];
      const k = key(nr, nc);
      if (nr < 0 || nc < 0 || nr >= SIZE || nc >= SIZE || blocked.has(k) || seen.has(k)) continue;
      seen.add(k);
      previous.set(k, key(r, c));
      queue.push([nr, nc]);
    }
  }
  const path: Cell[] = [];
  let at: number | undefined = key(GOAL[0], GOAL[1]);
  while (at !== undefined) {
    path.unshift([Math.floor(at / SIZE), at % SIZE]);
    at = previous.get(at);
  }
  return path;
}

/**
 * Landing-page illustration: a scripted walk on a larger grid that loops on its
 * own. Rewards follow the Grid room rule (-1 per move, +10 at the exit) but
 * nothing here is a trained policy or backend output.
 */
export function HeroScene() {
  const path = useMemo(route, []);
  const total = path.length - 1;
  const [step, setStep] = useState(0);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(Math.min(5, total));
    } else {
      setMoving(true);
    }
  }, [total]);

  useEffect(() => {
    if (!moving) return;
    const timer = window.setTimeout(
      () => setStep((s) => (s >= total ? 0 : s + 1)),
      step >= total ? 2200 : 650,
    );
    return () => window.clearTimeout(timer);
  }, [moving, step, total]);

  return (
    <div>
      <IsoGrid
        rows={SIZE}
        cols={SIZE}
        agent={path[step] ?? START}
        goal={GOAL}
        obstacles={OBSTACLES}
        trail={path.slice(0, step + 1)}
        reward={step > 0 ? { key: step, value: step === total ? 10 : -1 } : null}
        goalLabel="Goal +10"
        ariaLabel="Isometric gridworld: an agent walking around obstacles to the goal"
      />
      <p className="mt-1 text-center font-mono text-[11px] text-muted-foreground">
        Illustrative scene · scripted path, not a trained policy
      </p>
    </div>
  );
}
