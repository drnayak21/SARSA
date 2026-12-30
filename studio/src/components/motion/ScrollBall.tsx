import { useEffect, useRef } from "react";

const GHOSTS = [0, 1, 2, 3, 4, 5];
const SWEEPS = 4.5;

/**
 * A ball that travels with the reader: its position is a function of how far
 * the page is scrolled, sweeping from one edge to the other on the way down.
 * A short tail follows behind it. Decorative only.
 */
export function ScrollBall() {
  const ball = useRef<HTMLDivElement>(null);
  const ghosts = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ball.current;
    if (!el) return;
    el.style.opacity = "1";

    const place = (p: number): [number, number] => {
      const margin = 28;
      const w = window.innerWidth - margin * 2;
      const x = margin + ((1 - Math.cos(p * Math.PI * SWEEPS)) / 2) * w;
      const y = window.innerHeight * (0.22 + 0.56 * p) + Math.sin(p * Math.PI * SWEEPS * 2) * 26;
      return [x, y];
    };

    let target = 0;
    let current = 0;
    const tail: number[] = GHOSTS.map(() => 0);
    let frame = 0;

    const read = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      target = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };
    const tick = () => {
      current += (target - current) * 0.14;
      const [x, y] = place(current);
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      el.dataset["progress"] = current.toFixed(3);
      let lead = current;
      GHOSTS.forEach((i) => {
        const prev = tail[i] ?? 0;
        const next = prev + (lead - prev) * 0.22;
        tail[i] = next;
        lead = next;
        const node = ghosts.current[i];
        if (node) {
          const [gx, gy] = place(next);
          node.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
          node.style.opacity = Math.abs(next - current) > 0.0004 ? String(0.5 - i * 0.07) : "0";
        }
      });
      frame = requestAnimationFrame(tick);
    };
    read();
    current = target;
    tail.fill(target);
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {GHOSTS.map((i) => (
        <div
          key={i}
          ref={(node) => {
            ghosts.current[i] = node;
          }}
          className="absolute left-0 top-0 -ml-1.5 -mt-1.5 size-3 rounded-full bg-trail opacity-0"
          style={{ scale: String(1 - i * 0.11) }}
        />
      ))}
      <div
        ref={ball}
        data-testid="scroll-ball"
        className="absolute left-0 top-0 -ml-2.5 -mt-2.5 size-5 rounded-full bg-trail opacity-0 shadow-[0_0_22px_var(--trail)] transition-opacity duration-500"
      />
    </div>
  );
}
