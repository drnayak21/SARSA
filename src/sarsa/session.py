"""Turn any supported Gymnasium instance into a Studio playtest."""
import base64
from io import BytesIO
from fastapi.encoders import jsonable_encoder
import numpy as np
from PIL import Image
from .environments import action_names


class Session:
    def __init__(self, env):
        self.env = env
        self.names = action_names(env)
        self.obs, self.info = env.reset()
        self.turn = 0
        self.reward = self.total = 0.
        self.action = None
        self.terminated = self.truncated = False

    def step(self, name):
        if self.terminated or self.truncated:
            raise RuntimeError("Reset the finished episode before stepping.")
        space = self.env.action_space
        index = space.sample() if name is None else space.start + self.names.index(name)
        self.obs, self.reward, self.terminated, self.truncated, self.info = self.env.step(index)
        self.action = self.names[int(index - space.start)]
        self.total += float(self.reward)
        self.turn += 1

    def snapshot(self):
        frame = None
        if self.env.render_mode == "rgb_array":
            buf = BytesIO()
            Image.fromarray(self.env.render()).save(buf, "PNG")
            frame = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
        status = "playing"
        if self.terminated:
            status = "won" if self.info.get("success") else "terminated"
        elif self.truncated:
            status = "turn limit"
        result = {"observation": self.obs, "info": self.info, "actions": self.names,
                  "action": self.action, "turn": self.turn, "total": self.total,
                  "reward": self.reward, "status": status, "terminated": self.terminated,
                  "truncated": self.truncated, "frame": frame}
        # Retain the original grid API's optional fields.
        for field in ("position", "goal", "blocked"):
            if field in self.info:
                result[field] = self.info[field]
        result["limit"] = getattr(self.env.spec, "max_episode_steps", None) or self.env.metadata.get("turn_limit")
        return jsonable_encoder(result, custom_encoder={np.ndarray: lambda a: a.tolist(),
                                                        np.generic: lambda n: n.item()})
