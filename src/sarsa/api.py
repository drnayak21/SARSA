"""Local, single-worker playtest API. Each browser tab owns one room."""
from pathlib import Path
from contextlib import asynccontextmanager
from uuid import UUID
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from .environments import catalog, make_env
from .doctor import diagnose
from .session import Session

rooms: dict[UUID, Session] = {}


@asynccontextmanager
async def lifespan(app):
    yield
    for session in rooms.values():
        session.env.close()
    rooms.clear()


app = FastAPI(title="SARSA Studio", lifespan=lifespan)


@app.get("/api/environments")
def environments():
    return catalog()


@app.get("/api/doctor")
def doctor(environment: str = "grid"):
    return diagnose(lambda: make_env(environment))


@app.post("/api/rooms/{room_id}/reset")
async def reset(room_id: UUID, environment: str = "grid"):
    env = None
    try:
        env = make_env(environment)
        new = Session(env)
        state = new.snapshot()
    except Exception as error:
        if env is not None:
            env.close()
        raise HTTPException(422, str(error)) from error
    old = rooms.get(room_id)
    rooms[room_id] = new
    if old is not None:
        old.env.close()
    return state


@app.post("/api/rooms/{room_id}/step")
async def step(room_id: UUID, action: str | None = None):
    session = rooms.get(room_id)
    if session is None:
        raise HTTPException(404, "Reset this session first.")
    if action is not None and action not in session.names:
        raise HTTPException(422, f"Choose one of {session.names}")
    try:
        session.step(action)
        return session.snapshot()
    except Exception as error:
        raise HTTPException(409, str(error)) from error


@app.post("/api/rooms/{room_id}/close")
async def close(room_id: UUID):
    session = rooms.pop(room_id, None)
    if session is not None:
        session.env.close()
    return {"closed": True}


dist = Path(__file__).resolve().parents[2] / "studio/dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True), name="studio")
