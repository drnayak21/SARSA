import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Intro } from "./components/motion/Intro";
import { Reveal } from "./components/motion/Reveal";
import { ScrollBall } from "./components/motion/ScrollBall";
import { Logo } from "./components/brand/Logo";
import { ThemeToggle } from "./components/layout/ThemeToggle";
import { HeroScene } from "./components/viz/HeroScene";
import { LineChart, type ChartPoint } from "./components/viz/LineChart";
import "./styles.css";
import "./style.css";

type Room = {
  frame: string | null; observation: unknown; actions: string[]; turn: number; limit: number | null;
  action: string | null; blocked: boolean; reward: number; total: number; status: string;
};

function Studio() {
  const [id] = useState(() => crypto.randomUUID());
  const [room, setRoom] = useState<Room | null>(null);
  const [action, setAction] = useState("random");
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [env, setEnv] = useState("grid");
  const [choices, setChoices] = useState<Record<string,string>>({grid:"Grid room"});
  const [report, setReport] = useState<{check:string;level:string;detail:string}[]>([]);
  const [returns, setReturns] = useState<ChartPoint[]>([]);
  const pending = useRef(false);

  async function command(kind: "reset" | "step", key = env) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const query = kind === "reset" ? "?environment=" + encodeURIComponent(key) : kind === "step" && action !== "random" ? "?action=" + encodeURIComponent(action) : "";
      const response = await fetch("/api/rooms/" + id + "/" + kind + query, {method: "POST"});
      if (!response.ok) throw Error((await response.json()).detail);
      const next: Room = await response.json();
      setRoom(next);
      const point = { x: next.turn, y: next.total };
      setReturns(points => kind === "reset" ? [point] : [...points, point]);
      setError("");
      if (next.status !== "playing") setRunning(false);
    } catch (err) {
      setError(String(err));
      setRunning(false);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    fetch("/api/environments").then(r => r.json()).then(setChoices).catch(e => setError(String(e)));
    void command("reset");
    const close = () => navigator.sendBeacon("/api/rooms/" + id + "/close");
    window.addEventListener("pagehide", close);
    return () => window.removeEventListener("pagehide", close);
  }, [id]);

  useEffect(() => {
    if (!running || busy || room?.status !== "playing") return;
    const timer = window.setTimeout(() => void command("step"), 450);
    return () => clearTimeout(timer);
  }, [running, busy, room, action]);

  const canStep = room?.status === "playing" && !busy;
  return <main>
    <Intro/>
    <ScrollBall/>
    <header><Logo/><ThemeToggle/></header>
    <div className="studio-hero bg-hero">
      <div>
        <h1>Browser playtest</h1>
        <p>Step through an environment and inspect each observation and reward.</p>
        <a href="#playtest">Open playtest ↓</a>
      </div>
      <HeroScene/>
    </div>
    <div id="playtest" className="grid gap-5 md:grid-cols-[3fr_2fr]">
      <section><label>Environment<select aria-label="Environment" value={env} disabled={busy || running} onChange={e => {
        const key = e.target.value;
        setEnv(key); setAction("random"); setRoom(null); setReturns([]); setReport([]); void command("reset", key);
      }}>{Object.entries(choices).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <div className="preview">{room?.frame
        ? <img alt="Current environment frame" src={room.frame}/>
        : <pre>{JSON.stringify(room?.observation ?? null, null, 2)}</pre>}</div>
      <div className="flex flex-wrap gap-2">
        <button disabled={!canStep || running} onClick={() => void command("step")}>Step</button>
        <button disabled={!running && !canStep} onClick={() => setRunning(!running)}>{running ? "Pause" : "Run"}</button>
        <button disabled={busy} onClick={() => {setRunning(false); void command("reset");}}>Reset</button>
      </div></section>
      <section><h2>Move inspector</h2><label>Action<select aria-label="Action" value={action} disabled={running || busy} onChange={e => setAction(e.target.value)}>
        {["random", ...(room?.actions ?? [])].map(a => <option key={a}>{a}</option>)}
      </select></label>
      <dl>{Object.entries({"Observation": JSON.stringify(room?.observation), "Last action":room?.action,
        "Turn":room && room.turn + (room.limit ? " / " + room.limit : ""), "Reward":room?.reward,
        "Episode return":room?.total, "Status":room?.status}).map(([key,value]) =>
        <div key={key}><dt>{key}</dt><dd>{value ?? "—"}</dd></div>)}</dl>
      <p role="status">{room?.blocked && "Blocked by wall"} {room?.status === "won" && "Exit reached"}</p>
      <button disabled={busy || running} onClick={async () => {
        setBusy(true);
        try {
          const response = await fetch("/api/doctor?environment=" + encodeURIComponent(env));
          if (!response.ok) throw Error("Doctor request failed");
          setReport(await response.json());
        } catch (e) {setError(String(e));} finally {setBusy(false);}
      }}>Run Environment Doctor</button>
      {report.length > 0 && <ul>{report.map(r => <li key={r.check}><b>{r.check} · {r.level}</b><br/>{r.detail}</li>)}</ul>}
      {error && <p role="alert">{error}</p>}</section>
    </div>
    <Reveal><section className="returns"><h2>Episode return</h2>
      <LineChart ariaLabel="Cumulative reward by turn" xLabel="Turn" yLabel="Return"
        series={[{ id: "return", label: "Return", color: "var(--chart-1)", points: returns }]}/>
    </section></Reveal>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Studio/>);
