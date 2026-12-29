"""Local, single-worker playtest API. Each browser tab owns one room."""
from pathlib import Path
from typing import Literal
from uuid import UUID
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from .playtest import Room

app = FastAPI(title="SARSA Studio")
rooms: dict[UUID, Room] = {}


@app.post("/api/rooms/{room_id}/reset")
async def reset(room_id: UUID):
    rooms[room_id] = Room()
    return rooms[room_id].snapshot()


@app.post("/api/rooms/{room_id}/step")
async def step(room_id: UUID, action: Literal["up", "down", "left", "right"] | None = None):
    room = rooms.get(room_id)
    if room is None:
        raise HTTPException(404, "Reset this session first.")
    try:
        return room.step(action)
    except ValueError as error:
        raise HTTPException(409, str(error)) from error


@app.post("/api/rooms/{room_id}/close")
async def close(room_id: UUID):
    rooms.pop(room_id, None)
    return {"closed": True}


dist = Path(__file__).resolve().parents[2] / "studio/dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True), name="studio")
