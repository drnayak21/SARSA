"""One persistent episode of the starter room."""
import random
from dataclasses import dataclass, asdict

MOVES = {"up": (-1, 0), "down": (1, 0), "left": (0, -1), "right": (0, 1)}
GOAL = (0, 2)
LIMIT = 20


@dataclass
class Room:
    position: tuple[int, int] = (1, 1)
    turn: int = 0
    total: int = 0
    action: str | None = None
    blocked: bool = False
    reward: int = 0
    status: str = "playing"

    def snapshot(self):
        return {**asdict(self), "goal": GOAL, "limit": LIMIT}

    def step(self, action=None):
        if self.status != "playing":
            raise ValueError("Reset the finished episode before stepping.")
        if action is None:
            action = random.choice(list(MOVES))
        dr, dc = MOVES[action]
        row, col = self.position
        target = row + dr, col + dc
        self.action = action
        self.blocked = not all(0 <= coordinate < 3 for coordinate in target)
        if not self.blocked:
            self.position = target
        self.turn += 1
        won = self.position == GOAL
        self.reward = 10 if won else -1
        self.total += self.reward
        if won:
            self.status = "won"
        elif self.turn == LIMIT:
            self.status = "turn limit"
        return self.snapshot()
