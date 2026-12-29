"""Translate the existing Room rules into Gymnasium's single-agent API."""
import gymnasium as gym
import numpy as np
from PIL import Image, ImageDraw
from .playtest import GOAL, MOVES, Room


class GridEnv(gym.Env):
    metadata = {"render_modes": ["rgb_array"], "turn_limit": 20, "action_names": list(MOVES)}
    render_mode = "rgb_array"

    def __init__(self):
        self.action_space = gym.spaces.Discrete(len(MOVES))
        self.observation_space = gym.spaces.MultiDiscrete([3, 3])
        self.room = Room()

    def info(self):
        return {"position": self.room.position, "goal": GOAL, "blocked": self.room.blocked,
                "success": self.room.status == "won"}

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.room = Room()
        return np.array(self.room.position), self.info()

    def step(self, action):
        if not self.action_space.contains(action):
            raise ValueError(f"Invalid grid action: {action}")
        self.room.step(self.metadata["action_names"][action])
        return (np.array(self.room.position), self.room.reward, self.room.status == "won",
                self.room.status == "turn limit", self.info())

    def render(self):
        image = Image.new("RGB", (360, 246), "#20261f")
        draw = ImageDraw.Draw(image)
        for row in range(3):
            for col in range(3):
                x, y = col * 120, row * 82
                draw.rounded_rectangle((x+2,y+2,x+118,y+80), 5, fill="#3c453a")
                if (row, col) == GOAL:
                    draw.rectangle((x+8,y+8,x+112,y+74), outline="#c0bd93")
                    draw.text((x+45,y+10), "EXIT", fill="white")
                if (row, col) == self.room.position:
                    draw.ellipse((x+50,y+33,x+70,y+53), fill="#ffd184")
        return np.asarray(image)
