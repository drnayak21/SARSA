import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";

export const INTRO_MS = 5000;
const SPLIT_AT = 3500;
const RIBBONS = [0, 1, 2, 3, 4, 5, 6, 7];
const NAME = "SARSA".split("");

/**
 * Five-second opening: a full-screen cover shows the logo and name, then
 * ribbons slide away to the left and right halves to uncover the page.
 * Plays once per browser tab; the inline script in __root hides it afterwards.
 */
export function Intro() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const finish = () => {
      root.dataset["intro"] = "done";
      try {
        sessionStorage.setItem("sarsa-intro", "1");
      } catch {
        /* private mode: the intro simply plays again next time */
      }
      setDone(true);
    };
    if (
      root.dataset["intro"] === "done" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      finish();
      return;
    }
    const timer = window.setTimeout(finish, INTRO_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (done) return null;

  const skip = () => {
    document.documentElement.dataset["intro"] = "done";
    try {
      sessionStorage.setItem("sarsa-intro", "1");
    } catch {
      /* ignore */
    }
    setDone(true);
  };

  return (
    <div className="intro-cover fixed inset-0 z-[100] overflow-hidden" data-testid="intro">
      {(["left", "right"] as const).map((side) => (
        <div
          key={side}
          aria-hidden="true"
          className="absolute inset-y-0 flex w-1/2 flex-col"
          style={{ [side]: 0 }}
        >
          {RIBBONS.map((i) => (
            <div
              key={i}
              className="-mb-px flex-1 bg-foreground"
              style={{
                animation: `ribbon-${side} 0.95s cubic-bezier(0.76, 0, 0.24, 1) forwards`,
                animationDelay: `${SPLIT_AT + (side === "left" ? i : RIBBONS.length - 1 - i) * 65}ms`,
              }}
            />
          ))}
        </div>
      ))}

      <div
        className="absolute inset-0 flex flex-col items-center justify-center text-background"
        style={{ animation: `intro-out 0.45s ease-in ${SPLIT_AT - 250}ms forwards` }}
      >
        <div style={{ animation: "intro-mark 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 0.2s both" }}>
          <Logo markOnly inverted className="[&_svg]:h-24 sm:[&_svg]:h-32" />
        </div>
        <p
          className="mt-8 font-display text-6xl font-extrabold tracking-tight sm:text-8xl"
          aria-label="SARSA"
        >
          {NAME.map((letter, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="inline-block"
              style={{
                animation: `intro-letter 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) ${900 + i * 140}ms both`,
              }}
            >
              {letter}
            </span>
          ))}
        </p>
        <p
          className="mt-5 font-mono text-xs uppercase tracking-[0.3em] opacity-70"
          style={{ animation: "intro-letter 0.6s ease-out 1.9s both" }}
        >
          Reinforcement learning studio
        </p>
        <span
          aria-hidden="true"
          className="mt-8 block h-px w-48 origin-left bg-background/60"
          style={{ animation: `intro-bar ${SPLIT_AT - 500}ms linear 0.3s both` }}
        />
      </div>

      <button
        type="button"
        onClick={skip}
        className="absolute bottom-6 right-6 rounded-md px-3 py-2 font-mono text-xs uppercase tracking-widest text-background/80 hover:text-background"
        style={{ animation: `intro-out 0.3s ease-in ${SPLIT_AT - 250}ms forwards` }}
      >
        Skip intro
      </button>
    </div>
  );
}
