import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

type Room = {
  position: number[]; goal: number[]; turn: number; limit: number;
  action: string | null; blocked: boolean; reward: number; total: number; status: string;
};

function Studio() {
  const [id] = useState(() => crypto.randomUUID());
  const [room, setRoom] = useState<Room | null>(null);
  const [action, setAction] = useState("random");
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  async function command(kind: "reset" | "step") {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const query = kind === "step" && action !== "random" ? "?action=" + action : "";
      const response = await fetch("/api/rooms/" + id + "/" + kind + query, {method: "POST"});
      if (!response.ok) throw Error((await response.json()).detail);
      const next: Room = await response.json();
      setRoom(next);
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
    <header><b>SARSA</b><span>Local studio</span></header>
    <h1>Browser playtest</h1>
    <div className="grid gap-5 md:grid-cols-[3fr_2fr]">
      <section><h2>Grid room</h2><div className="board" aria-label="Three by three room">
        {Array.from({length:9}, (_, i) => {
          const point = [Math.floor(i/3), i%3].join(",");
          const player = point === room?.position.join(",");
          const goal = point === room?.goal.join(",");
          return <div key={i} title={point} className={goal ? "exit" : ""}>
            {player && <strong aria-label="Agent">●</strong>}{goal && <small>EXIT</small>}
          </div>;
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <button disabled={!canStep || running} onClick={() => void command("step")}>Step</button>
        <button disabled={!running && !canStep} onClick={() => setRunning(!running)}>{running ? "Pause" : "Run"}</button>
        <button disabled={busy} onClick={() => {setRunning(false); void command("reset");}}>Reset</button>
      </div></section>
      <section><h2>Move inspector</h2><label>Action<select value={action} disabled={running || busy} onChange={e => setAction(e.target.value)}>
        {["random","up","down","left","right"].map(a => <option key={a}>{a}</option>)}
      </select></label>
      <dl>{Object.entries({"Position": room?.position.join(", "), "Last action":room?.action,
        "Turn":room && room.turn + " / " + room.limit, "Reward":room?.reward,
        "Episode return":room?.total, "Status":room?.status}).map(([key,value]) =>
        <div key={key}><dt>{key}</dt><dd>{value ?? "—"}</dd></div>)}</dl>
      <p role="status">{room?.blocked && "Blocked by wall"} {room?.status === "won" && "Exit reached"}</p>
      {error && <p role="alert">{error}</p>}</section>
    </div></main>;
}
createRoot(document.getElementById("root")!).render(<Studio/>);
